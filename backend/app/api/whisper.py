import asyncio
import hashlib
import json
import os
from collections.abc import AsyncIterator
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import NamedTemporaryFile
from typing import IO, Annotated

from fastapi import APIRouter, HTTPException, Query, Request
from huggingface_hub import get_token
from starlette.concurrency import run_in_threadpool
from starlette.responses import StreamingResponse

from app.core import DATA_DIR
from app.schema.whisper_config import WhisperConfig
from app.service.whisper_generation import DIARIZATION_MODEL, DIARIZATION_SETUP
from app.service.whisper_jobs import run_whisper_job

router = APIRouter(prefix="/api/transcripts", tags=["transcripts"])
# Keep inference jobs from competing for memory and writing the same cache entry concurrently.
worker = ThreadPoolExecutor(max_workers=1, thread_name_prefix="whisper")
default_cache = DATA_DIR / "whisper-cache"
_HEARTBEAT_SECONDS = 15


@router.post("/whisper", summary="Transcribe a recording", response_class=StreamingResponse, responses={
    415: {"description": "The recording was not sent as application/octet-stream."},
    422: {"description": "Invalid settings, an empty recording, or missing diarization credentials."},
}, openapi_extra={
    "requestBody": {"required": True, "content": {"application/octet-stream": {
        "schema": {"type": "string", "format": "binary"},
    }}},
    "responses": {"200": {"description": "One JSON event per line until a result or error event.",
                          "content": {"application/x-ndjson": {"schema": {"type": "string"}}}}},
})
async def transcribe_media(request: Request, settings: Annotated[WhisperConfig, Query()]) -> StreamingResponse:
    """Send the raw audio or video as the request body and pass model settings as query parameters.

    The response is newline-delimited JSON. `progress` events give a `stage` and a `percent`
    (`null` for indeterminate progress); `heartbeat` events keep an idle connection open.
    A final `result` contains `transcript` and `cached`, for example
    `{"type":"result","transcript":{"segments":[]},"cached":false}`.
    After streaming begins, failures arrive as a final `error` event with a `message`.
    Requests rejected before streaming receive an HTTP error response instead.
    """
    _require_recording_content_type(request)
    token = _diarization_token(settings)
    upload = NamedTemporaryFile(prefix="turnnotes-media-", delete=False)
    path = Path(upload.name)
    try:
        with upload:
            cache_key = await _spool_recording(request, upload, _cache_salt(settings))
        cache_dir = Path(os.environ.get("TURNNOTES_WHISPER_CACHE", default_cache)).expanduser()
        return _WhisperStream().start(path, cache_dir / f"{cache_key}.json", settings, token)
    except BaseException:
        # A successfully submitted job takes ownership of the recording.
        path.unlink(missing_ok=True)
        raise


def _require_recording_content_type(request: Request) -> None:
    content_type = request.headers.get("content-type", "").split(";", 1)[0].strip().lower()
    if content_type != "application/octet-stream":
        raise HTTPException(415, "Send the audio or video file as application/octet-stream.")


def _diarization_token(settings: WhisperConfig) -> str | None:
    if not settings.diarize:
        return None
    token = (os.getenv("pyannote_read_token") or "").strip() or get_token()
    if not token:
        raise HTTPException(422, f"No Hugging Face login or read token was found. {DIARIZATION_SETUP}")
    return token


def _cache_salt(settings: WhisperConfig) -> bytes:
    salt = b"\0whisperx-3.8.6-turnnotes-v1\0" + settings.model_dump_json().encode()
    if settings.diarize:
        salt += DIARIZATION_MODEL.encode()
    return salt


async def _spool_recording(request: Request, upload: IO[bytes], cache_salt: bytes) -> str:
    digest = hashlib.sha256()
    size = 0
    async for chunk in request.stream():
        if not chunk:
            continue
        digest.update(chunk)
        size += await run_in_threadpool(upload.write, chunk)
    if size == 0:
        raise HTTPException(422, "Choose a non-empty audio or video file.")
    digest.update(cache_salt)
    return digest.hexdigest()


class _WhisperStream:
    """Bridge one transcription worker job to its async NDJSON response."""

    def __init__(self) -> None:
        self._loop = asyncio.get_running_loop()
        self._events: asyncio.Queue[tuple[str, bool]] = asyncio.Queue()
        self._last_progress: tuple[str, int | None] | None = None

    def start(
        self, path: Path, cache_file: Path, settings: WhisperConfig, token: str | None,
    ) -> StreamingResponse:
        response = StreamingResponse(self._stream(), media_type="application/x-ndjson", headers={
            "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no",
        })
        self._report("Waiting for the transcription worker", None)
        self._loop.run_in_executor(worker, self._run, path, cache_file, settings, token)
        return response

    def _emit(self, event: dict[str, object], *, final: bool = False) -> None:
        payload = json.dumps(event, ensure_ascii=False, allow_nan=False) + "\n"
        try:
            self._loop.call_soon_threadsafe(self._events.put_nowait, (payload, final))
        except RuntimeError:
            # The worker may finish after the client disconnects and its loop closes.
            if not self._loop.is_closed():
                raise

    def _report(self, stage: str, percent: float | None) -> None:
        progress = (stage, None if percent is None else int(percent))
        if progress == self._last_progress:
            return
        self._last_progress = progress
        self._emit({"type": "progress", "stage": stage, "percent": progress[1]})

    def _run(self, path: Path, cache_file: Path, settings: WhisperConfig, token: str | None) -> None:
        event = run_whisper_job(path, cache_file, settings, token, self._report)
        self._emit(event, final=True)

    async def _stream(self) -> AsyncIterator[str]:
        while True:
            try:
                payload, final = await asyncio.wait_for(self._events.get(), timeout=_HEARTBEAT_SECONDS)
            except TimeoutError:
                yield '{"type":"heartbeat"}\n'
                continue
            yield payload
            if final:
                return

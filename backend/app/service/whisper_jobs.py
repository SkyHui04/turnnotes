import json
import logging
from pathlib import Path
from tempfile import NamedTemporaryFile

from app.schema.whisper_config import WhisperConfig
from app.service.whisper_generation import (
    Progress,
    WhisperGenerationError,
    generate_whisper,
)

logger = logging.getLogger(__name__)


def run_whisper_job(
    recording: Path, cache_file: Path, settings: WhisperConfig, token: str | None, report: Progress,
) -> dict[str, object]:
    """Produce a terminal event and remove the uploaded recording, even after a disconnect."""
    try:
        try:
            return _transcribe_with_cache(recording, cache_file, settings, token, report)
        finally:
            recording.unlink(missing_ok=True)
    except WhisperGenerationError as error:
        return {"type": "error", "message": str(error)}
    except Exception:
        logger.exception("Whisper transcription failed")
        return {"type": "error", "message": "Whisper transcription failed. Check the Turnnotes server logs, then retry."}


def _transcribe_with_cache(
    recording: Path, cache_file: Path, settings: WhisperConfig, token: str | None, report: Progress,
) -> dict[str, object]:
    try:
        transcript = json.loads(cache_file.read_text(encoding="utf-8"))
    except (FileNotFoundError, json.JSONDecodeError):
        transcript = generate_whisper(recording, settings, token, report)
        report("Saving the Whisper transcript", None)
        cache_file.parent.mkdir(parents=True, exist_ok=True)
        temporary_cache = None
        try:
            with NamedTemporaryFile(mode="w", encoding="utf-8", dir=cache_file.parent, delete=False) as output:
                temporary_cache = Path(output.name)
                json.dump(transcript, output, ensure_ascii=False, allow_nan=False)
            temporary_cache.replace(cache_file)
        finally:
            if temporary_cache is not None:
                temporary_cache.unlink(missing_ok=True)
        return {"type": "result", "transcript": transcript, "cached": False}

    return {"type": "result", "transcript": transcript, "cached": True}

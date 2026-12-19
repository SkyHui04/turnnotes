import asyncio
import json
from functools import partial
from pathlib import Path
from tempfile import NamedTemporaryFile
from threading import Event

import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("TURNNOTES_WHISPER_CACHE", str(tmp_path / "cache"))
    for name in ("pyannote_read_token", "HF_TOKEN", "HUGGING_FACE_HUB_TOKEN"):
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setattr("huggingface_hub.constants.HF_TOKEN_PATH", tmp_path / "hf-token")
    with TestClient(app) as client:
        yield client


def transcribe(client, params=None, media=b"recording"):
    return client.post("/api/transcripts/whisper", params=params, content=media,
                       headers={"Content-Type": "application/octet-stream"})


@pytest.mark.parametrize("params", [
    {"model": "/tmp/local-model"}, {"device": "mps"}, {"compute_type": "float16"},
    {"batch_size": 0}, {"batch_size": 1.5}, {"language": "english"},
    {"language": "es"}, {"min_speakers": 2}, {"diarize": True, "min_speakers": 0},
    {"diarize": True, "min_speakers": 3, "max_speakers": 2},
])
def test_whisper_rejects_invalid_settings(client, params):
    assert transcribe(client, params).status_code == 422


def test_whisper_requires_media_and_a_token_for_diarization(client, tmp_path, monkeypatch):
    monkeypatch.setattr("app.api.whisper.NamedTemporaryFile", partial(NamedTemporaryFile, dir=tmp_path))
    assert transcribe(client, media=b"").status_code == 422
    assert not list(tmp_path.glob("turnnotes-media-*"))
    response = transcribe(client, {"diarize": True})
    assert response.status_code == 422
    assert "hf auth login" in response.json()["detail"]


def test_whisper_removes_upload_if_worker_submission_fails(client, tmp_path, monkeypatch):
    monkeypatch.setattr("app.api.whisper.NamedTemporaryFile", partial(NamedTemporaryFile, dir=tmp_path))

    def reject_job(*args):
        assert len(list(tmp_path.glob("turnnotes-media-*"))) == 1
        raise RuntimeError("worker unavailable")

    monkeypatch.setattr("app.api.whisper.worker.submit", reject_job)
    with pytest.raises(RuntimeError, match="worker unavailable"):
        transcribe(client)
    assert not list(tmp_path.glob("turnnotes-media-*"))


@pytest.mark.parametrize(("env_name", "expected_token"), [
    (None, "hf_saved"), ("HF_TOKEN", "hf_override"), ("pyannote_read_token", "hf_override"),
])
def test_diarization_uses_saved_hugging_face_login_or_env_override(client, tmp_path, monkeypatch,
                                                                 env_name, expected_token):
    (tmp_path / "hf-token").write_text("hf_saved", encoding="utf-8")
    if env_name:
        monkeypatch.setenv(env_name, " hf_override ")

    def generate(path, settings, token, report):
        assert settings.diarize and settings.min_speakers == 2 and settings.max_speakers is None
        assert token == expected_token
        return {"segments": []}

    monkeypatch.setattr("app.service.whisper_jobs.generate_whisper", generate)
    response = transcribe(client, {"diarize": True, "min_speakers": 2})
    assert response.status_code == 200
    assert json.loads(list(response.iter_lines())[-1])["type"] == "result"
    assert expected_token not in response.text


def test_whisper_streams_progress_and_reuses_cache(client, monkeypatch):
    monkeypatch.setenv("pyannote_read_token", "hf_unused")
    uploads = []
    transcript = {"segments": [{"start": 0, "end": 1, "text": "Hello", "words": []}], "language": "en"}

    def generate(path, settings, token, report):
        uploads.append(Path(path))
        assert path.read_bytes() == b"recording"
        assert settings.model == "small.en"
        assert settings.language == "auto"
        assert settings.batch_size == 4
        assert settings.device == "cpu" and settings.compute_type == "int8"
        assert token is None
        report("Transcribing speech", 50.1)
        report("Transcribing speech", 50.9)
        return transcript

    monkeypatch.setattr("app.service.whisper_jobs.generate_whisper", generate)
    response = transcribe(client)
    assert response.headers["content-type"] == "application/x-ndjson"
    events = [json.loads(line) for line in response.iter_lines()]
    assert events == [
        {"type": "progress", "stage": "Waiting for the transcription worker", "percent": None},
        {"type": "progress", "stage": "Transcribing speech", "percent": 50},
        {"type": "progress", "stage": "Saving the Whisper transcript", "percent": None},
        {"type": "result", "transcript": transcript, "cached": False},
    ]
    assert not uploads[0].exists()

    cached = [json.loads(line) for line in transcribe(client, {"batch_size": 4}).iter_lines()]
    assert cached[-1] == {"type": "result", "transcript": transcript, "cached": True}
    assert len(uploads) == 1
    transcribe(client, {"batch_size": 8})
    assert len(uploads) == 2


def test_whisper_failure_is_streamed_and_can_be_retried(client, monkeypatch):
    def fail(path, settings, token, report):
        raise RuntimeError("internal details")

    monkeypatch.setattr("app.service.whisper_jobs.generate_whisper", fail)
    events = [json.loads(line) for line in transcribe(client).iter_lines()]
    assert events[-1]["type"] == "error"
    assert "internal details" not in events[-1]["message"]

    monkeypatch.setattr("app.service.whisper_jobs.generate_whisper", lambda *args: {"segments": []})
    assert json.loads(list(transcribe(client).iter_lines())[-1])["cached"] is False


def test_whisper_sends_heartbeat_and_caches_job_after_client_disconnects(client, monkeypatch):
    finish = Event()
    uploads = []

    def generate(path, settings, token, report):
        uploads.append(path)
        assert finish.wait(timeout=5)
        return {"segments": [], "language": "en"}

    monkeypatch.setattr("app.service.whisper_jobs.generate_whisper", generate)
    monkeypatch.setattr("app.api.whisper._HEARTBEAT_SECONDS", 0.01)

    async def disconnect_after_heartbeat():
        heartbeat = asyncio.Event()
        event_types = []
        messages = iter([{"type": "http.request", "body": b"recording", "more_body": False}])

        async def receive():
            message = next(messages, None)
            if message is not None:
                return message
            await heartbeat.wait()
            return {"type": "http.disconnect"}

        async def send(message):
            if message["type"] == "http.response.body":
                event_type = json.loads(message["body"])["type"]
                event_types.append(event_type)
                if event_type == "heartbeat":
                    heartbeat.set()

        await app({
            "type": "http", "asgi": {"spec_version": "2.3"},
            "method": "POST", "path": "/api/transcripts/whisper",
            "headers": [(b"content-type", b"application/octet-stream")],
            "query_string": b"",
        }, receive, send)
        assert event_types[:2] == ["progress", "heartbeat"]

    try:
        asyncio.run(asyncio.wait_for(disconnect_after_heartbeat(), timeout=5))
    finally:
        finish.set()

    event = json.loads(list(transcribe(client).iter_lines())[-1])
    assert event == {"type": "result", "transcript": {"segments": [], "language": "en"}, "cached": True}
    assert len(uploads) == 1
    assert not uploads[0].exists()

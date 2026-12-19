import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture
def client():
    with TestClient(app) as client:
        yield client


@pytest.mark.parametrize(("options", "line"), [
    ({"notation": "plain"}, "Hello there."),
    ({"notation": "jts"}, "Hello (0.2) there."),
    ({"notation": "jts", "jts_config": None}, "Hello (0.2) there."),
    ({"notation": "jts", "jts_config": {"long_pause": 0.5}}, "Hello (.) there."),
])
def test_draft_route_serializes_ordered_segments(client: TestClient, fixed_benchmark: None,
                                                 aligned_segment: dict, options: dict, line: str) -> None:
    response = client.post("/api/transcripts/draft", json={"whisper_transcript": {"segments": [aligned_segment]}, **options})
    assert response.status_code == 200
    assert response.json() == {
        "speakers": {"A": {"speaker_id": "A", "name": "A", "avg_relative_word_duration": 1}},
        "segments": [
            {"segment_type": "anchor", "timestamp": 1},
            {"segment_type": "line", "speaker_id": "A", "line": line, "metadata": {}, "text_format": "plain"},
            {"segment_type": "anchor", "timestamp": 1.5},
        ],
    }


def test_draft_route_accepts_an_empty_recording(client: TestClient) -> None:
    response = client.post("/api/transcripts/draft", json={"notation": "plain", "whisper_transcript": {"segments": []}})
    assert response.status_code == 200
    assert response.json() == {"speakers": {}, "segments": []}


@pytest.mark.parametrize("notation", ["plain", "jts"])
@pytest.mark.parametrize("words", [None, [], [{"word": "Hello", "start": 1}]])
def test_draft_route_preserves_unaligned_text(client: TestClient, aligned_segment: dict, notation: str, words) -> None:
    aligned_segment["text"] = "Hello there."
    if words is None:
        aligned_segment.pop("words")
    else:
        aligned_segment["words"] = words
    response = client.post("/api/transcripts/draft", json={
        "notation": notation, "whisper_transcript": {"segments": [aligned_segment]},
    })
    assert response.status_code == 200
    before, line, after = response.json()["segments"]
    assert line["line"] == "Hello there."
    assert (before["timestamp"], after["timestamp"]) == (1, 1.5)


def test_draft_route_rejects_reversed_word_times(client: TestClient, aligned_segment: dict) -> None:
    aligned_segment["words"][0]["end"] = 0.5
    response = client.post("/api/transcripts/draft", json={
        "notation": "plain", "whisper_transcript": {"segments": [aligned_segment]},
    })
    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["body", "whisper_transcript", "segments", 0, "words", 0, "end"]


@pytest.mark.parametrize(("options", "field"), [
    ({}, "notation"), ({"notation": "unknown"}, "notation"),
    ({"notation": "jts", "jts_config": {"small_pause": 0}}, "jts_config"),
])
def test_draft_route_rejects_invalid_options(client: TestClient, options: dict, field: str) -> None:
    response = client.post("/api/transcripts/draft", json={"whisper_transcript": {"segments": []}, **options})
    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["body", field]


def test_draft_route_rejects_malformed_json(client: TestClient) -> None:
    response = client.post("/api/transcripts/draft", content="{", headers={"Content-Type": "application/json"})
    assert response.status_code == 422
    assert response.json()["detail"][0]["type"] == "json_invalid"


def test_draft_route_reports_missing_pronunciation_data(client: TestClient, aligned_segment: dict,
                                                       monkeypatch: pytest.MonkeyPatch) -> None:
    def missing_data(_: str) -> float:
        raise LookupError("missing language data")

    monkeypatch.setattr("app.service.transcript_preprocess.presegment.benchmark_pronounce_word", missing_data)
    response = client.post("/api/transcripts/draft", json={
        "notation": "jts", "whisper_transcript": {"segments": [aligned_segment]},
    })
    assert response.status_code == 503
    assert "missing language data" in response.json()["detail"]

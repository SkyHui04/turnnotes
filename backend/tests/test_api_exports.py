import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.mark.parametrize(("format", "media_type", "expected"), [
    ("txt", "text/plain", " >> 00:00:01,000"),
    ("csv", "text/csv", "speaker,line,start,end"),
    ("tex", "application/x-tex", r"\begin{tabular}"),
    ("srt", "application/x-subrip", "00:00:01,000 --> 00:00:02,000"),
    ("ttml", "application/ttml+xml", '<p begin="00:00:01.000" end="00:00:02.000"'),
])
def test_export_returns_downloadable_formats(format: str, media_type: str, expected: str) -> None:
    response = TestClient(app).post("/api/transcripts/export", json={
        "format": format, "include_timestamps": True, "transcript": {"speakers": {}, "segments": [
            {"segment_type": "anchor", "timestamp": 1},
            {"segment_type": "line", "speaker_id": "", "line": "Edited words", "metadata": {}},
            {"segment_type": "anchor", "timestamp": 2},
        ]},
    })
    assert response.status_code == 200
    assert response.headers["Content-Type"].split(";")[0] == media_type
    assert response.headers["Content-Disposition"] == f'attachment; filename="transcript.{format}"'
    assert expected in response.text and "Edited words" in response.text


def test_export_reports_a_missing_timed_boundary() -> None:
    response = TestClient(app).post("/api/transcripts/export", json={
        "format": "srt", "transcript": {"speakers": {}, "segments": [
            {"segment_type": "anchor", "timestamp": 1},
            {"segment_type": "line", "speaker_id": "", "line": "Edited words", "metadata": {}},
        ]},
    })
    assert response.status_code == 422
    assert "closing timestamp anchor" in response.json()["detail"]


@pytest.mark.parametrize("format", ["srt", "ttml"])
@pytest.mark.parametrize("labels", [True, False])
def test_timed_export_respects_the_inline_speaker_option(format: str, labels: bool) -> None:
    response = TestClient(app).post("/api/transcripts/export", json={
        "format": format, "include_speaker_labels": labels, "transcript": {
            "speakers": {"SPEAKER_01": {"speaker_id": "SPEAKER_01", "name": "Host", "avg_relative_word_duration": 1}},
            "segments": [
                {"segment_type": "anchor", "timestamp": 1},
                {"segment_type": "line", "speaker_id": "SPEAKER_01", "line": "Welcome.", "metadata": {}},
                {"segment_type": "anchor", "timestamp": 2},
            ],
        },
    })
    assert response.status_code == 200
    assert ("[Host] Welcome." in response.text) is labels
    if format == "ttml":
        assert 'ttm:agent="SPEAKER_01"' in response.text
        assert "<ttm:name>Host</ttm:name>" in response.text

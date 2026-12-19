import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.schema.transcript import AnchorSegment, ContentSegment, Speaker, Transcript
from app.service.transcript_conversion import (
    compile_csv,
    compile_md,
    compile_srt,
    compile_txt,
)
from app.service.transcript_markdown import markdown_to_text


@pytest.mark.parametrize("example", json.loads((Path(__file__).parent / "fixtures" / "transcript_markdown.json").read_text()))
def test_shared_markdown_examples(example: dict[str, str]) -> None:
    assert markdown_to_text(example["source"]) == example["plain"]


def test_exports_render_markdown_only_for_opted_in_segments() -> None:
    transcript = Transcript(speakers={"A": Speaker(speaker_id="A", name="Ana", avg_relative_word_duration=1)}, segments=[
        AnchorSegment(timestamp=1),
        ContentSegment(speaker_id="A", line="↑ *hello* (.) <u>world</u> <img src=x>", metadata={}, text_format="markdown"),
        ContentSegment(speaker_id="", line="[overlap] >fast< *literal*", metadata={}),
        AnchorSegment(timestamp=2),
    ])
    assert compile_txt(transcript) == "Ana:  ↑ hello (.) world <img src=x>\n        [overlap] >fast< *literal*\n"
    assert compile_md(transcript, include_timestamps=True) == (
        "`00:00:01,000`\n\n**Ana:** ↑ *hello* (.) <u>world</u> \\<img src=x\\>\n\n"
        "\\[overlap\\] \\>fast\\< \\*literal\\*\n\n`00:00:02,000`\n"
    )
    assert "↑ hello (.) world <img src=x>" in compile_csv(transcript)
    assert "↑ hello (.) world &lt;img src=x&gt;" in compile_srt(transcript)


def test_export_route_downloads_markdown() -> None:
    response = TestClient(app).post("/api/transcripts/export", json={"format": "md", "transcript": {
        "speakers": {}, "segments": [{"segment_type": "line", "speaker_id": "", "line": "<u>hi</u>",
                                      "metadata": {}, "text_format": "markdown"}],
    }})
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/markdown")
    assert response.headers["content-disposition"] == 'attachment; filename="transcript.md"'
    assert response.text == "<u>hi</u>\n"

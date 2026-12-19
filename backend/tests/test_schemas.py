import pytest
from pydantic import ValidationError

from app.schema.draft import DraftRequest
from app.schema.jts import JtsConfig
from app.schema.transcript import AnchorSegment, ContentSegment, Transcript
from app.schema.whisper import WhisperSegment, WhisperTranscript, WhisperWordSegment


def test_jts_defaults_and_inclusive_boundaries() -> None:
    assert JtsConfig().model_dump() == {
        "fast_pace_scaler": 0.5, "slow_pace_scaler": 1.5, "slower_pace_scaler": 2.0,
        "small_pause": 0.08, "long_pause": 0.2, "uncertainty_threshold": 0.025,
    }
    assert JtsConfig(fast_pace_scaler=0, slower_pace_scaler=1.5, uncertainty_threshold=0).uncertainty_threshold == 0
    assert JtsConfig(uncertainty_threshold=1).uncertainty_threshold == 1


@pytest.mark.parametrize(("field", "value"), [
    ("fast_pace_scaler", -0.01), ("fast_pace_scaler", 1),
    ("slow_pace_scaler", 1), ("slower_pace_scaler", 1.49),
    ("small_pause", 0), ("small_pause", -0.1),
    ("long_pause", 0.08), ("long_pause", 0.07),
    ("uncertainty_threshold", -0.01), ("uncertainty_threshold", 1.01),
])
def test_jts_rejects_out_of_range_config(field: str, value: float) -> None:
    with pytest.raises(ValidationError, match=field):
        JtsConfig.model_validate({field: value})


def test_whisper_segment_validates_aligned_words_and_optional_fields(aligned_segment: dict) -> None:
    transcript = WhisperTranscript.model_validate({"segments": [aligned_segment]})
    first, second = transcript.segments[0].words
    assert (first.word, first.start, first.end, first.score, first.speaker) == ("Hello", 1, 1.125, None, None)
    assert second.score == 1
    assert transcript.language is None and transcript.segments[0].avg_logprob is None
    assert transcript.word_segments == []
    transcript.word_segments.append(first)
    assert WhisperTranscript(segments=[]).word_segments == []


def test_word_requires_text_but_supports_missing_timestamps() -> None:
    with pytest.raises(ValidationError) as error:
        WhisperWordSegment.model_validate({"start": 1, "end": 2})
    assert error.value.errors()[0]["loc"] == ("word",)
    assert WhisperWordSegment.model_validate({"word": "Hello"}).start is None


@pytest.mark.parametrize(("updates", "field"), [
    ({"start": "bad"}, "start"), ({"start": float("nan")}, "start"),
    ({"end": float("inf")}, "end"), ({"start": -1}, "start"),
    ({"end": 0.5}, "end"), ({"word": "  "}, "word"),
])
def test_word_rejects_invalid_values(updates: dict, field: str) -> None:
    with pytest.raises(ValidationError) as error:
        WhisperWordSegment.model_validate({"word": "Hello", "start": 1, "end": 2, **updates})
    assert error.value.errors()[0]["loc"] == (field,)


def test_segment_defaults_to_no_aligned_words(aligned_segment: dict) -> None:
    aligned_segment.pop("words")
    assert WhisperSegment.model_validate(aligned_segment).words == []


def test_segment_rejects_reversed_times(aligned_segment: dict) -> None:
    with pytest.raises(ValidationError, match="end must be at or after start"):
        WhisperSegment.model_validate({**aligned_segment, "end": 0.5})


def test_top_level_word_list_can_retain_partial_timestamps() -> None:
    transcript = WhisperTranscript.model_validate({"segments": [], "word_segments": [{"word": "Hello", "start": 0}]})
    assert transcript.word_segments[0].end is None


@pytest.mark.parametrize("notation", ["plain", "jts"])
def test_draft_request_accepts_both_notations_with_optional_config(notation: str) -> None:
    data = {"notation": notation, "whisper_transcript": {"segments": []}}
    assert DraftRequest.model_validate(data).jts_config is None
    assert DraftRequest.model_validate({**data, "jts_config": None}).jts_config is None
    configured = DraftRequest.model_validate({**data, "jts_config": {"small_pause": 0.1}})
    assert configured.jts_config is not None and configured.jts_config.small_pause == 0.1


def test_transcript_round_trip_preserves_row_order_and_metadata() -> None:
    data = {
        "speakers": {"A": {"speaker_id": "A", "name": "Ana", "avg_relative_word_duration": 1.25}},
        "segments": [
            {"timestamp": 1.234567},
            {"speaker_id": "A", "line": "one\ntwo", "metadata": {"notes": ["cut", {"at": 1.4}]}},
            {"segment_type": "anchor", "timestamp": 2.5},
        ],
    }
    transcript = Transcript.model_validate(data)
    first, line, last = transcript.segments
    assert isinstance(first, AnchorSegment) and first.timestamp == 1.234567
    assert isinstance(line, ContentSegment) and line.line == "one\ntwo" and line.metadata == data["segments"][1]["metadata"]
    assert isinstance(last, AnchorSegment) and last.timestamp == 2.5
    assert transcript.speakers["A"].name == "Ana"
    assert Transcript.model_validate_json(transcript.model_dump_json()) == transcript


@pytest.mark.parametrize("segment", [
    {"segment_type": "unknown", "timestamp": 1},
    {"segment_type": "line", "timestamp": 1},
])
def test_transcript_rejects_bad_segment_tags_and_payloads(segment: dict) -> None:
    with pytest.raises(ValidationError):
        Transcript.model_validate({"speakers": {}, "segments": [segment]})

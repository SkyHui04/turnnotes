import pytest

from app.core import UNKNOWN_SPEAKER
from app.schema.jts import JtsConfig
from app.schema.transcript import AnchorSegment, ContentSegment
from app.schema.whisper import WhisperTranscript
from app.service.transcript_preprocess.chunks import PauseChunk
from app.service.transcript_preprocess.pretranscript import PreTranscript


def speech(text: str, start: float, end: float, speaker: str | None = None) -> dict:
    return {"start": start, "end": end, "text": text, "speaker": speaker,
            "words": [{"word": text, "start": start, "end": end}]}


def line(text: str, speaker: str = "A") -> ContentSegment:
    return ContentSegment(line=text, speaker_id=speaker, metadata={})


def anchor(timestamp: float) -> AnchorSegment:
    return AnchorSegment(timestamp=timestamp)


def test_empty_whisper_transcript_builds_empty_drafts() -> None:
    source = PreTranscript.from_whisper(WhisperTranscript(segments=[]))
    simple = source.build_simple()
    assert simple.segments == [] and simple.speakers == {}
    assert source.build_jts(JtsConfig()) == simple


def test_pretranscript_keeps_short_silence_between_segments_and_aggregates_speakers(fixed_benchmark: None) -> None:
    source = PreTranscript.from_whisper(WhisperTranscript.model_validate({"segments": [
        speech("one", 1, 1.125, "A"), speech("two", 1.125, 1.375, "A"),
        speech("three", 1.40625, 1.53125, "B"), speech("four", 1.5, 1.625),
    ]}))
    assert list(source.speakers) == ["A", "B", UNKNOWN_SPEAKER]
    assert source.speakers["A"].avg_relative_word_duration == 1.5
    assert source.speakers["B"].avg_relative_word_duration == 1
    silence, = [pre_segment for pre_segment in source.pre_segments if pre_segment.speaker_id == ""]
    assert silence.chunks == [PauseChunk(duration=0.03125)]

    expected = [anchor(1), line("one"), anchor(1.125), line("two"), anchor(1.375), anchor(1.40625),
                line("three", "B"), anchor(1.53125), anchor(1.5), line("four", UNKNOWN_SPEAKER), anchor(1.625)]
    assert source.build_simple().segments == source.build_jts(JtsConfig()).segments == expected
    marked = source.build_jts(JtsConfig(small_pause=0.02)).segments
    assert marked == [*expected[:5], line("(.)", ""), *expected[5:]]


def test_full_pipeline_uses_config_to_decide_if_pause_breaks_fast_run(fixed_benchmark: None) -> None:
    source = PreTranscript.from_whisper(WhisperTranscript.model_validate({"segments": [{
        "start": 0, "end": 0.65625, "text": "one two later", "speaker": "A",
        "words": [
            {"word": "one", "start": 0, "end": 0.03125},
            {"word": "two", "start": 0.0625, "end": 0.09375},
            {"word": "later", "start": 0.21875, "end": 0.65625},
        ],
    }]}))
    assert source.build_simple().segments == [anchor(0), line("one two later"), anchor(0.65625)]
    assert source.build_jts(JtsConfig()).segments == [anchor(0), line(">one two< (.) la::ter"), anchor(0.65625)]
    assert source.build_jts(JtsConfig(small_pause=0.02)).segments == [
        anchor(0), line("one (.) two (.) la::ter"), anchor(0.65625),
    ]
    assert [chunk.duration for chunk in source.pre_segments[0].chunks if isinstance(chunk, PauseChunk)] == [0, 0.03125, 0.125]


def test_zero_duration_keeps_both_anchors_around_content(fixed_benchmark: None) -> None:
    source = PreTranscript.from_whisper(WhisperTranscript.model_validate({"segments": [speech("one", 1, 1, "A")]}))
    assert source.speakers["A"].avg_relative_word_duration == 1
    assert source.build_simple().segments == [anchor(1), line("one"), anchor(1)]


def test_zero_benchmark_uses_neutral_speaker_average(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr("app.service.transcript_preprocess.presegment.benchmark_pronounce_word", lambda _: 0)
    source = PreTranscript.from_whisper(WhisperTranscript.model_validate({"segments": [speech("one", 1, 2, "A")]}))
    assert source.speakers["A"].avg_relative_word_duration == 1

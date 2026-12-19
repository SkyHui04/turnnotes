from dataclasses import replace

import pytest

from app.core import NO_SPEAKER, UNKNOWN_SPEAKER
from app.schema.jts import JtsConfig
from app.schema.transcript import AnchorSegment, ContentSegment, Speaker
from app.schema.whisper import WhisperSegment
from app.service.transcript_preprocess.chunks import AnyChunk, PauseChunk, WordChunk
from app.service.transcript_preprocess.jts_rendering import (
    DEFAULT_MARKER_RULES,
    MarkerRule,
    render_jts,
)
from app.service.transcript_preprocess.presegment import PreSegment


def word(text: str, duration: float = 1, *, overlap: bool = False, uncertain: bool = False) -> WordChunk:
    return WordChunk(word=text, duration=duration, intonation_marker="", benchmark_word_duration=1,
                     overlapping=overlap, certainty_score=0 if uncertain else 1)


@pytest.mark.parametrize("speaker", ["A", None, ""])
def test_presegment_keeps_raw_pauses_and_unicode_tokens(fixed_benchmark: None, speaker: str | None) -> None:
    source = WhisperSegment.model_validate({
        "start": 1, "end": 2, "text": "“Café 中文… !", "speaker": speaker,
        "words": [
            {"word": " “Café ", "start": 1, "end": 1.25, "score": 0.5},
            {"word": "中文…", "start": 1.375, "end": 1.625},
            {"word": "!", "start": 1.5, "end": 1.75},
        ],
    })
    segment = PreSegment.from_whisper(source)
    assert (segment.start, segment.end, segment.speaker_id) == (1, 2, speaker or UNKNOWN_SPEAKER)
    assert [chunk.duration for chunk in segment.chunks if isinstance(chunk, PauseChunk)] == [0, 0.125, -0.125]
    words = [chunk for chunk in segment.chunks if isinstance(chunk, WordChunk)]
    assert [(chunk.word, chunk.intonation_marker, chunk.certainty_score) for chunk in words] == [
        ("“Café", "", 0.5), ("中文", "…", None), ("", "!", None),
    ]
    assert segment.total_spoken_duration() == 0.75
    assert segment.total_benchmark_duration() == 0.375
    content = segment.build_simple()[1]
    assert isinstance(content, ContentSegment)
    assert content.line == "“Café 中文… !"


@pytest.mark.parametrize(("chunks", "expected"), [
    ([word("  one  "), word("two")], "one two"),
    ([word("one", 0.25)], "one"),
    ([word("one", 0.25), PauseChunk(duration=0), word("two", 0.25)], ">one two<"),
    ([word("one", 0.25), PauseChunk(duration=0.125), word("two", 0.25)], "one (.) two"),
    ([word("middle", 1.5)], "mid:dle"),
    ([word("middle", 2)], "mid::dle"),
    ([word("two  words", 1.5)], "two :words"),
    ([word("one", 1.5), word("two", 2)], "<one two>"),
    ([word("one", overlap=True, uncertain=True)], "[(one)]"),
    ([word("one", overlap=True), word("two", overlap=True, uncertain=True),
      word("three", uncertain=True), word("four")], "[one (two)] (three) four"),
])
def test_build_jts_renders_exact_spacing_and_balanced_annotations(chunks: list[AnyChunk], expected: str) -> None:
    speaker = Speaker(speaker_id="A", name="Ana", avg_relative_word_duration=1)
    segment = PreSegment(speaker_id="A", chunks=chunks, start=1.125, end=2.25)
    assert segment.build_jts(JtsConfig(), {"A": speaker}) == [
        AnchorSegment(timestamp=1.125), ContentSegment(speaker_id="A", line=expected, metadata={}),
        AnchorSegment(timestamp=2.25),
    ]


def test_slow_marker_can_require_three_consecutive_words() -> None:
    rules = tuple(replace(rule, minimum_run=3) if rule.name == "slow" else rule for rule in DEFAULT_MARKER_RULES)
    chunks = [word("one", 1.5), word("two", 2), PauseChunk(duration=0.125),
              word("three", 1.5), PauseChunk(duration=0), word("four", 2), word("five", 1.5)]
    assert render_jts(chunks, JtsConfig(), 1, rules=rules) == "o:ne t::wo (.) <three four five>"


def test_marker_priority_controls_how_crossing_spans_reopen() -> None:
    chunks = [word("one", 1.5), word("two", 2, uncertain=True), word("three", uncertain=True)]
    assert render_jts(chunks, JtsConfig(), 1) == "<one (two)> (three)"

    rules = tuple(replace(rule, priority=0) if rule.name == "uncertain" else rule for rule in DEFAULT_MARKER_RULES)
    assert render_jts(chunks, JtsConfig(), 1, rules=rules) == "<one> (<two> three)"


def test_custom_marker_can_use_word_data_without_changing_the_renderer() -> None:
    quiet = MarkerRule("quiet", "°", "°", priority=5, matches=lambda word, _: word.chunk.word in {"one", "two"})
    chunks = [word("one"), word("two", uncertain=True), word("THREE")]
    assert render_jts(chunks, JtsConfig(), 1, rules=(*DEFAULT_MARKER_RULES, quiet)) == "°one (two)° THREE"


def test_pause_only_segment_emits_anchors_but_no_blank_line() -> None:
    segment = PreSegment(speaker_id=NO_SPEAKER, chunks=[PauseChunk(duration=0.125)], start=0, end=0.125)
    start, end = AnchorSegment(timestamp=0), AnchorSegment(timestamp=0.125)
    assert segment.build_simple() == [start, end]
    assert segment.build_jts(JtsConfig(small_pause=0.15), {}) == [start, end]
    assert segment.build_jts(JtsConfig(), {}) == [start, ContentSegment(speaker_id="", line="(.)", metadata={}), end]


def test_zero_duration_empty_segment_emits_one_anchor() -> None:
    segment = PreSegment(speaker_id=NO_SPEAKER, chunks=[], start=1, end=1)
    assert segment.build_simple() == segment.build_jts(JtsConfig(), {}) == [AnchorSegment(timestamp=1)]

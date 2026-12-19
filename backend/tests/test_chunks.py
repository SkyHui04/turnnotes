from abc import ABC
from typing import Literal

import pytest
from pydantic import TypeAdapter, ValidationError

from app.schema.jts import JtsConfig
from app.service.transcript_preprocess.chunks import (
    AnyChunk,
    BaseChunk,
    PauseChunk,
    WordChunk,
)


def test_chunk_registration_rejects_missing_or_duplicate_tag() -> None:
    class AbstractChunk(BaseChunk, ABC):
        pass

    assert AbstractChunk not in BaseChunk._registry.values()

    with pytest.raises(TypeError, match="must define 'chunk_type' as a Literal"):
        class NoTag(PauseChunk):
            pass

    with pytest.raises(ValueError, match="Duplicate chunk_type 'pause'"):
        class DuplicatePause(PauseChunk):
            chunk_type: Literal["pause"] = "pause"


def test_chunk_validation_dispatches_dicts_and_preserves_instances() -> None:
    adapter = TypeAdapter(AnyChunk)
    pause = adapter.validate_python({"chunk_type": "pause", "duration": 0.125})
    word = adapter.validate_python({
        "chunk_type": "word", "duration": 0.25, "word": "hello", "intonation_marker": "?",
        "benchmark_word_duration": 0.125, "overlapping": False, "certainty_score": None,
    })
    assert isinstance(pause, PauseChunk) and pause.duration == 0.125
    assert isinstance(word, WordChunk) and word.build_simple() == "hello?"
    assert adapter.validate_python(pause) is pause
    assert adapter.validate_python(word) is word


@pytest.mark.parametrize("value", [{"duration": 1}, {"chunk_type": 3, "duration": 1}])
def test_chunk_validation_rejects_missing_or_nonstring_tag(value: dict) -> None:
    with pytest.raises(TypeError, match="Invalid type for chunk_type"):
        TypeAdapter(AnyChunk).validate_python(value)


@pytest.mark.parametrize("value", [{"chunk_type": "unknown", "duration": 1}, {"chunk_type": "pause"}, 1])
def test_chunk_validation_rejects_unknown_tag_bad_payload_and_scalar(value: object) -> None:
    with pytest.raises(ValidationError):
        TypeAdapter(AnyChunk).validate_python(value)


@pytest.mark.parametrize(("duration", "expected"), [
    (0.49, "fast"), (0.5, "normal"), (1.49, "normal"), (1.5, "slow"), (1.99, "slow"), (2, "slower"),
])
def test_word_pacing_thresholds(duration: float, expected: str) -> None:
    word = WordChunk(word="hi", intonation_marker="!", duration=duration, benchmark_word_duration=0.5,
                     overlapping=False, certainty_score=None)
    assert word.relative_word_duration == duration / 0.5
    assert word.total_spoken_duration() == duration
    assert word.total_benchmark_duration() == 0.5
    assert word.jts_pacing(JtsConfig(), mean_duration=2) == expected
    assert word.build_jts(JtsConfig()) == word.build_simple() == "hi!"


@pytest.mark.parametrize("benchmark", [0, -0.5])
def test_word_relative_duration_uses_neutral_value_for_nonpositive_benchmark(benchmark: float) -> None:
    word = WordChunk(word="hi", intonation_marker="", duration=0.25, benchmark_word_duration=benchmark,
                     overlapping=False, certainty_score=None)
    assert word.relative_word_duration == 1


@pytest.mark.parametrize(("score", "expected"), [(None, False), (0.024, True), (0.025, False), (0.026, False)])
def test_word_uncertainty_is_strictly_below_threshold(score: float | None, expected: bool) -> None:
    word = WordChunk(word="hi", intonation_marker="", duration=0.125, benchmark_word_duration=0.125,
                     overlapping=False, certainty_score=score)
    assert word.jts_uncertain(JtsConfig()) is expected


@pytest.mark.parametrize(("duration", "mark"), [
    (-0.1, ""), (0, ""), (0.079, ""), (0.08, "(.)"), (0.19, "(.)"), (0.2, "(0.2)"), (0.56, "(0.6)"),
])
def test_pause_mark_thresholds_and_duration_totals(duration: float, mark: str) -> None:
    pause = PauseChunk(duration=duration)
    assert pause.build_jts(JtsConfig()) == mark
    assert pause.build_simple() == ""
    assert pause.total_spoken_duration() == pause.total_benchmark_duration() == 0

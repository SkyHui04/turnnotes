from __future__ import annotations

from collections.abc import Callable, Sequence
from dataclasses import dataclass, field
from itertools import groupby

from app.schema.jts import JtsConfig
from app.service.transcript_preprocess.chunks import AnyChunk, WordChunk, WordChunkPace


@dataclass(frozen=True)
class WordContext:
    chunk: WordChunk
    pace: WordChunkPace | None


@dataclass(frozen=True)
class MarkerRule:
    """Wrap matching visible words; lower priorities are the outer spans."""

    name: str
    opening: str
    closing: str
    priority: int
    matches: Callable[[WordContext, JtsConfig], bool]
    minimum_run: int = 1
    short_run: Callable[[WordContext], str] | None = None

    def apply(self, chunks: Sequence[_VisibleChunk], config: JtsConfig) -> None:
        for matched, run in groupby(chunks, key=lambda chunk: chunk.word is not None and self.matches(chunk.word, config)):
            if not matched:
                continue
            words = list(run)
            if len(words) >= self.minimum_run:
                for chunk in words:
                    chunk.markers.append(self)
            elif self.short_run is not None:
                for chunk in words:
                    assert chunk.word is not None
                    chunk.text = self.short_run(chunk.word)


@dataclass
class _VisibleChunk:
    text: str
    word: WordContext | None
    markers: list[MarkerRule] = field(default_factory=list)


def _lengthen_word(word: WordContext) -> str:
    chunk = word.chunk
    midpoint = max(1, len(chunk.word) // 2)
    lengthening = ":" if word.pace == "slow" else "::"
    text = chunk.word[:midpoint] + lengthening + chunk.word[midpoint:] + chunk.intonation_marker
    return " ".join(text.split())


DEFAULT_MARKER_RULES = (
    MarkerRule("overlap", "[", "]", priority=10, matches=lambda word, _: word.chunk.overlapping),
    MarkerRule("fast", ">", "<", priority=20, minimum_run=2, matches=lambda word, _: word.pace == "fast"),
    MarkerRule("slow", "<", ">", priority=20, minimum_run=2, short_run=_lengthen_word,
               matches=lambda word, _: word.pace in ("slow", "slower")),
    MarkerRule("uncertain", "(", ")", priority=30, matches=lambda word, config: word.chunk.jts_uncertain(config)),
)


def render_jts(
    chunks: Sequence[AnyChunk], config: JtsConfig, mean_word_duration: float,
    *, rules: Sequence[MarkerRule] = DEFAULT_MARKER_RULES,
) -> str:
    visible = _visible_chunks(chunks, config, mean_word_duration)
    for rule in sorted(rules, key=lambda rule: rule.priority):
        rule.apply(visible, config)
    return _render_spans(visible)


def _visible_chunks(chunks: Sequence[AnyChunk], config: JtsConfig, mean_word_duration: float) -> list[_VisibleChunk]:
    visible = []
    for chunk in chunks:
        text = " ".join(chunk.build_jts(config).split())
        if not text:
            continue
        word = None
        if isinstance(chunk, WordChunk):
            pace = chunk.jts_pacing(config, mean_word_duration) if chunk.word else None
            word = WordContext(chunk, pace)
        visible.append(_VisibleChunk(text, word))
    return visible


def _render_spans(chunks: Sequence[_VisibleChunk]) -> str:
    active: list[MarkerRule] = []
    parts: list[str] = []
    for chunk in chunks:
        # Keep the common outer spans; close and reopen any inner spans that cross.
        common = 0
        for current, desired in zip(active, chunk.markers):
            if current is not desired:
                break
            common += 1
        parts.extend(rule.closing for rule in reversed(active[common:]))
        if parts:
            parts.append(" ")
        parts.extend(rule.opening for rule in chunk.markers[common:])
        parts.append(chunk.text)
        active = chunk.markers
    parts.extend(rule.closing for rule in reversed(active))
    return "".join(parts)

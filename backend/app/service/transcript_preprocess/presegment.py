import re

from pydantic import BaseModel

from app.core import NO_SPEAKER, UNKNOWN_SPEAKER
from app.schema.jts import JtsConfig
from app.schema.transcript import AnchorSegment, ContentSegment, Segment, Speaker
from app.schema.whisper import WhisperSegment
from app.service.transcript_preprocess.chunks import AnyChunk, PauseChunk, WordChunk
from app.service.transcript_preprocess.jts_rendering import render_jts
from app.util.pacing_benchmark import benchmark_pronounce_word


class PreSegment(BaseModel):
    speaker_id: str
    chunks: list[AnyChunk]
    start: float
    end: float
    unaligned_text: str | None = None

    @classmethod
    def from_whisper(cls, whisper_segment: WhisperSegment) -> "PreSegment":
        speaker_id = whisper_segment.speaker or UNKNOWN_SPEAKER
        if not whisper_segment.words or any(word.start is None or word.end is None for word in whisper_segment.words):
            return cls(speaker_id=speaker_id, chunks=[], start=whisper_segment.start, end=whisper_segment.end,
                       unaligned_text=whisper_segment.text.strip())

        chunks: list[AnyChunk] = []
        last_word_end = whisper_segment.start

        for word_segment in whisper_segment.words:
            start, end = word_segment.start, word_segment.end
            assert start is not None and end is not None  # Incomplete alignment returned above.
            chunks.append(PauseChunk(duration=start - last_word_end))

            suffix = re.search(r"[^\w]+\Z", word_segment.word)
            split_at = suffix.start() if suffix else len(word_segment.word)
            chunks.append(WordChunk(
                word=word_segment.word[:split_at],
                intonation_marker=word_segment.word[split_at:],
                duration=end - start,
                benchmark_word_duration=benchmark_pronounce_word(word_segment.word),
                overlapping=False,  # This input does not establish whether speech overlaps.
                certainty_score=word_segment.score,
            ))
            last_word_end = end

        return cls(speaker_id=speaker_id, chunks=chunks, start=whisper_segment.start, end=whisper_segment.end)

    def total_spoken_duration(self) -> float:
        return sum(chunk.total_spoken_duration() for chunk in self.chunks)

    def total_benchmark_duration(self) -> float:
        return sum(chunk.total_benchmark_duration() for chunk in self.chunks)

    def build_jts(self, config: JtsConfig, speakers: dict[str, Speaker]) -> list[Segment]:
        if self.unaligned_text is not None:
            return self._build_segments(self.unaligned_text)

        mean_speaker_duration = speakers[self.speaker_id].avg_relative_word_duration if self.speaker_id != NO_SPEAKER else 1.0
        return self._build_segments(render_jts(self.chunks, config, mean_speaker_duration))

    def build_simple(self) -> list[Segment]:
        if self.unaligned_text is not None:
            return self._build_segments(self.unaligned_text)
        if self.speaker_id == NO_SPEAKER:
            return self._build_segments("")
        chunk_texts = [chunk.build_simple() for chunk in self.chunks]
        return self._build_segments(" ".join(text for text in chunk_texts if text))

    def _build_segments(self, line: str) -> list[Segment]:
        segments: list[Segment] = [AnchorSegment(timestamp=self.start)]
        if line.strip():
            segments.append(ContentSegment(speaker_id=self.speaker_id, line=line, metadata={}))
        if segments[-1].segment_type != "anchor" or self.end != self.start:
            segments.append(AnchorSegment(timestamp=self.end))
        return segments

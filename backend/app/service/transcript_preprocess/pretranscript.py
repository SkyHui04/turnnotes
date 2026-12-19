from collections.abc import Iterable

from pydantic import BaseModel

from app.core import NO_SPEAKER
from app.schema.jts import JtsConfig
from app.schema.transcript import Segment, Speaker, Transcript
from app.schema.whisper import WhisperSegment, WhisperTranscript
from app.service.transcript_preprocess.chunks import PauseChunk
from app.service.transcript_preprocess.presegment import PreSegment


class PreTranscript(BaseModel):
    speakers: dict[str, Speaker]
    pre_segments: list[PreSegment]

    @classmethod
    def from_whisper(cls, whisper_transcript: WhisperTranscript) -> "PreTranscript":
        pre_segments = _build_pre_segments(whisper_transcript.segments)
        return cls(speakers=_measure_speakers(pre_segments), pre_segments=pre_segments)

    def build_jts(self, config: JtsConfig) -> Transcript:
        return Transcript(
            speakers=self.speakers,
            segments=self._merge_segment_groups(pre_segment.build_jts(config=config, speakers=self.speakers) for pre_segment in self.pre_segments)
        )

    def build_simple(self) -> Transcript:
        return Transcript(
            speakers=self.speakers,
            segments=self._merge_segment_groups(pre_segment.build_simple() for pre_segment in self.pre_segments)
        )

    @staticmethod
    def _merge_segment_groups(segment_groups: Iterable[list[Segment]]) -> list[Segment]:
        results: list[Segment] = []

        for segment_group in segment_groups:
            for segment in segment_group:
                if (segment.segment_type == "anchor" and results and results[-1].segment_type == "anchor"
                        and segment.timestamp == results[-1].timestamp):
                    continue
                results.append(segment)

        return results


def _build_pre_segments(segments: list[WhisperSegment]) -> list[PreSegment]:
    pre_segments: list[PreSegment] = []
    previous_end = segments[0].start if segments else 0.0
    for segment in segments:
        if segment.start > previous_end:
            pre_segments.append(PreSegment(
                speaker_id=NO_SPEAKER,
                chunks=[PauseChunk(duration=segment.start - previous_end)],
                start=previous_end,
                end=segment.start,
            ))
        pre_segments.append(PreSegment.from_whisper(segment))
        previous_end = segment.end
    return pre_segments


def _measure_speakers(segments: list[PreSegment]) -> dict[str, Speaker]:
    durations: dict[str, tuple[float, float]] = {}
    for segment in segments:
        if segment.speaker_id == NO_SPEAKER:
            continue
        spoken, benchmark = durations.get(segment.speaker_id, (0.0, 0.0))
        durations[segment.speaker_id] = (
            spoken + segment.total_spoken_duration(), benchmark + segment.total_benchmark_duration(),
        )

    return {
        speaker_id: Speaker(
            speaker_id=speaker_id,
            name=speaker_id,
            avg_relative_word_duration=spoken / benchmark if spoken > 0 and benchmark > 0 else 1.0,
        )
        for speaker_id, (spoken, benchmark) in durations.items()
    }

from typing import Any, Literal

from pydantic import BaseModel, Field


class Speaker(BaseModel):
    speaker_id: str
    name: str
    avg_relative_word_duration: float

class ContentSegment(BaseModel):
    segment_type: Literal['line'] = Field("line", init=False, frozen=True)
    speaker_id: str
    line: str
    metadata: dict[str, Any]
    text_format: Literal['plain', 'markdown'] = 'plain'

class AnchorSegment(BaseModel):
    segment_type: Literal['anchor'] = Field("anchor", init=False, frozen=True)
    timestamp: float

type Segment = ContentSegment | AnchorSegment

class Transcript(BaseModel):
    speakers: dict[str, Speaker]
    segments: list[Segment]

from typing import Annotated

from pydantic import (
    BaseModel,
    Field,
    StringConstraints,
    ValidationInfo,
    field_validator,
)

Timestamp = Annotated[float, Field(ge=0, allow_inf_nan=False)]
WordText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]


def _validate_end(end: float | None, info: ValidationInfo) -> float | None:
    start = info.data.get("start")
    if start is not None and end is not None and end < start:
        raise ValueError("end must be at or after start")
    return end


class WhisperWordSegment(BaseModel):
    word: WordText
    start: Timestamp | None = None
    end: Timestamp | None = None
    score: float | None = None
    speaker: str | None = None

    _end_after_start = field_validator("end")(_validate_end)


class WhisperSegment(BaseModel):
    start: Timestamp
    end: Timestamp
    text: str
    words: list[WhisperWordSegment] = Field(default_factory=list)
    avg_logprob: float | None = None
    speaker: str | None = None

    _end_after_start = field_validator("end")(_validate_end)


class WhisperTranscript(BaseModel):
    segments: list[WhisperSegment]
    word_segments: list[WhisperWordSegment] = Field(default_factory=list)
    language: str | None = None

from typing import Literal, Self

from pydantic import BaseModel, ConfigDict, Field, model_validator


class WhisperConfig(BaseModel):
    model_config = ConfigDict(extra="forbid")

    model: Literal[
        "tiny.en", "tiny", "base.en", "base", "small.en", "small", "medium.en", "medium",
        "large-v1", "large-v2", "large-v3", "large", "large-v3-turbo", "turbo",
        "distil-medium.en", "distil-small.en", "distil-large-v2", "distil-large-v3", "distil-large-v3.5",
    ] = "small.en"
    language: str = Field(default="auto", pattern=r"^(auto|[a-z]{2,3})$")
    device: Literal["cpu", "cuda"] = "cpu"
    compute_type: Literal["default", "int8", "float32", "float16"] = "int8"
    batch_size: int = Field(default=4, ge=1, le=64)
    diarize: bool = False
    min_speakers: int | None = Field(default=None, ge=1)
    max_speakers: int | None = Field(default=None, ge=1)

    @model_validator(mode="after")
    def check_compatible_settings(self) -> Self:
        if self.model.endswith(".en") and self.language not in ("auto", "en"):
            raise ValueError("English-only models require English or automatic language selection.")
        if self.device == "cpu" and self.compute_type == "float16":
            raise ValueError("Float16 requires a compatible CUDA device. Use int8 or float32 on CPU.")
        if not self.diarize and (self.min_speakers is not None or self.max_speakers is not None):
            raise ValueError("Speaker bounds require diarization.")
        if self.min_speakers is not None and self.max_speakers is not None and self.min_speakers > self.max_speakers:
            raise ValueError("Minimum speakers must be at most maximum speakers.")
        return self

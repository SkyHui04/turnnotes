from abc import ABC, abstractmethod
from typing import Annotated, Any, ClassVar, Literal, get_args, get_origin

from pydantic import (
    BaseModel,
    Field,
    ValidatorFunctionWrapHandler,
    WrapValidator,
    computed_field,
)

from app.schema.jts import JtsConfig


class BaseChunk(BaseModel, ABC):
    _registry: ClassVar[dict[str, type["BaseChunk"]]] = {}
    chunk_type: str = Field("", frozen=True)
    duration: float

    def __init_subclass__(cls, **kwargs: Any) -> None:
        super().__init_subclass__(**kwargs)

        if ABC in cls.__bases__:
            return

        annotation = cls.__annotations__.get("chunk_type")
        if get_origin(annotation) is not Literal:
            raise TypeError(f"{cls.__name__} must define 'chunk_type' as a Literal.")

        chunk_type_val = get_args(annotation)[0]
        if chunk_type_val in BaseChunk._registry:
            raise ValueError(f"Duplicate chunk_type '{chunk_type_val}' on {cls.__name__}")

        BaseChunk._registry[chunk_type_val] = cls

    @classmethod
    def _validate_polymorphic(cls, value: Any, handler: ValidatorFunctionWrapHandler) -> "BaseChunk":
        if isinstance(value, BaseChunk):
            return value

        if isinstance(value, dict):
            chunk_type = value.get("chunk_type")
            if not isinstance(chunk_type, str):
                raise TypeError(f"Invalid type for chunk_type: {type(chunk_type).__name__}")
            target_cls = cls._registry.get(chunk_type)
            if target_cls is None:
                raise ValueError(f"Unknown chunk_type: {chunk_type!r}")
            return target_cls.model_validate(value)

        return handler(value)

    def total_spoken_duration(self) -> float:
        return 0.

    def total_benchmark_duration(self) -> float:
        return 0.

    @abstractmethod
    def build_jts(self, config: JtsConfig) -> str:
        pass

    @abstractmethod
    def build_simple(self) -> str:
        pass


AnyChunk = Annotated[BaseChunk, WrapValidator(BaseChunk._validate_polymorphic)]


type WordChunkPace = Literal["normal", "fast", "slow", "slower"]


class WordChunk(BaseChunk):
    chunk_type: Literal["word"] = "word" # type: ignore
    word: str
    intonation_marker: str
    benchmark_word_duration: float
    overlapping: bool
    certainty_score: float | None

    @computed_field
    @property
    def relative_word_duration(self) -> float:
        return self.duration / self.benchmark_word_duration if self.benchmark_word_duration > 0 else 1.0

    def total_spoken_duration(self) -> float:
        return self.duration

    def total_benchmark_duration(self) -> float:
        return self.benchmark_word_duration

    def jts_pacing(self, config: JtsConfig, mean_duration: float) -> WordChunkPace:
        normalized = self.relative_word_duration / mean_duration
        if normalized >= config.slower_pace_scaler:
            return "slower"
        elif normalized >= config.slow_pace_scaler:
            return "slow"
        elif normalized >= config.fast_pace_scaler:
            return "normal"
        else:
            return "fast"

    def jts_uncertain(self, config: JtsConfig) -> bool:
        return self.certainty_score is not None and self.certainty_score < config.uncertainty_threshold

    def build_jts(self, config: JtsConfig) -> str:
        return self.word + self.intonation_marker

    def build_simple(self) -> str:
        return self.word + self.intonation_marker


class PauseChunk(BaseChunk):
    chunk_type: Literal["pause"] = "pause" # type: ignore

    def build_jts(self, config: JtsConfig) -> str:
        if self.duration >= config.long_pause:
            return f"({self.duration:.1f})"
        elif self.duration >= config.small_pause:
            return "(.)"
        else:
            return ""

    def build_simple(self) -> str:
        return ""

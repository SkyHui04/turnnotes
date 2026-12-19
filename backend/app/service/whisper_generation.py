import os
from collections.abc import Callable
from pathlib import Path
from typing import TYPE_CHECKING, cast

from app.schema.whisper_config import WhisperConfig

if TYPE_CHECKING:
    from numpy import ndarray
    from pandas import DataFrame
    from whisperx.schema import AlignedTranscriptionResult, TranscriptionResult


DIARIZATION_MODEL = "pyannote/speaker-diarization-community-1"
DIARIZATION_SETUP = (
    "Accept the Hugging Face terms for Community-1, then run hf auth login or set pyannote_read_token "
    "or HF_TOKEN on the Turnnotes backend. See the diarization setup guide."
)
Progress = Callable[[str, float | None], None]


class WhisperGenerationError(Exception):
    """An actionable error that can be shown to the user."""


def generate_whisper(path: Path, settings: WhisperConfig, token: str | None, report: Progress) -> dict[str, object]:
    # Defer ML imports so the editor and conversion APIs can start without loading torch.
    report("Preparing WhisperX", None)
    os.environ.setdefault("PYANNOTE_METRICS_ENABLED", "0")
    language = _validate_settings(settings)
    audio = _read_audio(path, report)
    transcript = _transcribe(audio, settings, language, report)
    if not transcript["segments"]:
        return {**transcript, "word_segments": []}

    detected_language = transcript["language"]
    result = _align_words(audio, transcript, settings.device, report)
    if settings.diarize:
        result = _assign_speakers(audio, result, settings, token, report)
    return {**result, "language": detected_language}


def _validate_settings(settings: WhisperConfig) -> str | None:
    import ctranslate2
    import torch
    from faster_whisper.tokenizer import _LANGUAGE_CODES

    language = None if settings.language == "auto" else settings.language
    if language is not None and language not in _LANGUAGE_CODES:
        raise WhisperGenerationError(f"Whisper does not support the language code '{language}'.")
    if settings.device == "cuda" and not torch.cuda.is_available():
        raise WhisperGenerationError("CUDA is unavailable on the Turnnotes server. Select CPU or configure CUDA.")
    if settings.compute_type != "default" and settings.compute_type not in ctranslate2.get_supported_compute_types(settings.device):
        raise WhisperGenerationError("This device does not support the selected compute type. Try Default or float32.")
    return "en" if settings.model.endswith(".en") else language


def _read_audio(path: Path, report: Progress) -> "ndarray":
    import whisperx

    report("Reading the recording", None)
    try:
        audio = whisperx.load_audio(str(path))
    except FileNotFoundError as error:
        raise WhisperGenerationError("FFmpeg is required on the Turnnotes server. Install it and add it to PATH.") from error
    except RuntimeError as error:
        raise WhisperGenerationError("Could not decode the recording. Choose an audio or video file with an audio track.") from error
    if not audio.size:
        raise WhisperGenerationError("The recording does not contain any audio samples.")
    return audio


def _transcribe(audio: "ndarray", settings: WhisperConfig, language: str | None, report: Progress) -> "TranscriptionResult":
    import whisperx

    report("Loading the Whisper model", None)
    model = whisperx.load_model(settings.model, settings.device, compute_type=settings.compute_type, language=language)
    report("Transcribing speech", None)
    return model.transcribe(audio, batch_size=settings.batch_size,
                            progress_callback=lambda percent: report("Transcribing speech", percent))


def _align_words(
    audio: "ndarray", transcript: "TranscriptionResult", device: str, report: Progress,
) -> "TranscriptionResult | AlignedTranscriptionResult":
    import whisperx
    from whisperx.alignment import DEFAULT_ALIGN_MODELS_HF, DEFAULT_ALIGN_MODELS_TORCH

    language = transcript["language"]
    if language not in DEFAULT_ALIGN_MODELS_TORCH and language not in DEFAULT_ALIGN_MODELS_HF:
        return transcript
    report("Loading the word alignment model", None)
    model, metadata = whisperx.load_align_model(language_code=language, device=device)
    report("Aligning words to the recording", None)
    return whisperx.align(transcript["segments"], model, metadata, audio, device,
                          progress_callback=lambda percent: report("Aligning words to the recording", percent))


def _assign_speakers(
    audio: "ndarray", transcript: "TranscriptionResult | AlignedTranscriptionResult",
    settings: WhisperConfig, token: str | None, report: Progress,
) -> "TranscriptionResult | AlignedTranscriptionResult":
    from huggingface_hub.errors import HfHubHTTPError
    from whisperx.diarize import DiarizationPipeline, assign_word_speakers

    report("Loading the speaker diarization model", None)
    try:
        diarize = DiarizationPipeline(model_name=DIARIZATION_MODEL, token=token, device=settings.device)
    except HfHubHTTPError as error:
        response = error.response
        if response is not None and response.status_code in (401, 403):
            raise WhisperGenerationError(f"Hugging Face denied access to a speaker model. {DIARIZATION_SETUP}") from error
        raise

    report("Identifying speakers", None)
    # WhisperX returns a DataFrame without embeddings; its annotation covers both modes.
    turns = cast("DataFrame", diarize(
        audio, min_speakers=settings.min_speakers, max_speakers=settings.max_speakers, return_embeddings=False,
        progress_callback=lambda percent: report("Identifying speakers", percent),
    ))
    report("Assigning speaker labels", None)
    return assign_word_speakers(turns, transcript)

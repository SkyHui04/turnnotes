import sys
from pathlib import Path
from types import ModuleType, SimpleNamespace

import pytest

from app.schema.whisper_config import WhisperConfig
from app.service.whisper_generation import WhisperGenerationError, generate_whisper


@pytest.fixture
def inference_modules(monkeypatch: pytest.MonkeyPatch) -> dict[str, ModuleType]:
    modules = {}
    for name in ("ctranslate2", "torch", "whisperx", "whisperx.alignment", "faster_whisper", "faster_whisper.tokenizer"):
        module = modules[name] = ModuleType(name)
        monkeypatch.setitem(sys.modules, name, module)
    modules["ctranslate2"].__dict__["get_supported_compute_types"] = lambda _: {"int8"}
    modules["faster_whisper.tokenizer"].__dict__["_LANGUAGE_CODES"] = {"en"}
    modules["whisperx.alignment"].__dict__.update(DEFAULT_ALIGN_MODELS_HF={"en": "model"}, DEFAULT_ALIGN_MODELS_TORCH={})
    return modules


def test_generation_releases_models_between_stages_and_keeps_detected_language(inference_modules, monkeypatch):
    stages = []
    audio = SimpleNamespace(size=10)
    aligned = {"segments": [{"text": "aligned"}], "word_segments": []}

    class Model:
        def transcribe(self, recording, *, batch_size, progress_callback):
            assert recording is audio and batch_size == 4
            progress_callback(50)
            return {"segments": [{"text": "raw"}], "language": "en"}

        def __del__(self):
            stages.append("released Whisper")

    class AlignmentModel:
        def __del__(self):
            stages.append("released alignment")

    def align(segments, model, metadata, recording, device, *, progress_callback):
        assert segments == [{"text": "raw"}] and recording is audio and device == "cpu"
        progress_callback(75)
        return aligned

    def assign(recording, transcript, settings, token, report):
        assert recording is audio and transcript is aligned and token == "hf_test"
        stages.append("diarization")
        return transcript

    inference_modules["whisperx"].__dict__.update(
        load_audio=lambda _: audio, load_model=lambda *args, **kwargs: Model(),
        load_align_model=lambda **kwargs: (AlignmentModel(), {}), align=align,
    )
    monkeypatch.setattr("app.service.whisper_generation._assign_speakers", assign)
    result = generate_whisper(Path("recording"), WhisperConfig(diarize=True), "hf_test",
                              lambda stage, percent: stages.append((stage, percent)))
    assert result == {**aligned, "language": "en"}
    assert stages == [
        ("Preparing WhisperX", None), ("Reading the recording", None), ("Loading the Whisper model", None),
        ("Transcribing speech", None), ("Transcribing speech", 50), "released Whisper",
        ("Loading the word alignment model", None), ("Aligning words to the recording", None),
        ("Aligning words to the recording", 75), "released alignment", "diarization",
    ]


@pytest.mark.parametrize("segments", [[], [{"text": "unaligned"}]])
def test_generation_skips_alignment_without_segments_or_a_supported_language(inference_modules, segments):
    transcript = {"segments": segments, "language": "und"}
    inference_modules["whisperx"].__dict__.update(
        load_audio=lambda _: SimpleNamespace(size=10),
        load_model=lambda *args, **kwargs: SimpleNamespace(transcribe=lambda *args, **kwargs: transcript),
    )
    result = generate_whisper(Path("recording"), WhisperConfig(diarize=not segments), None, lambda *_: None)
    assert result == (transcript if segments else {**transcript, "word_segments": []})


@pytest.mark.parametrize(("error", "message"), [
    (FileNotFoundError(), "FFmpeg is required"), (RuntimeError(), "Could not decode the recording"),
])
def test_audio_decode_errors_are_actionable(inference_modules, error, message):
    def load_audio(_):
        raise error

    inference_modules["whisperx"].__dict__["load_audio"] = load_audio
    with pytest.raises(WhisperGenerationError, match=message):
        generate_whisper(Path("recording"), WhisperConfig(), None, lambda *_: None)

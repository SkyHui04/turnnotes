import pytest


@pytest.fixture
def fixed_benchmark(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr("app.service.transcript_preprocess.presegment.benchmark_pronounce_word", lambda _: 0.125)


@pytest.fixture
def aligned_segment() -> dict:
    return {
        "start": 1,
        "end": 1.5,
        "text": "Hello there.",
        "speaker": "A",
        "words": [
            {"word": " Hello ", "start": 1, "end": 1.125},
            {"word": "there.", "start": 1.375, "end": 1.5, "score": 1},
        ],
    }

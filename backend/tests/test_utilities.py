import sys
from types import ModuleType

import pytest

from app.core import get_g2p
from app.util.format import format_timestamp
from app.util.pacing_benchmark import benchmark_pronounce_word


@pytest.mark.parametrize(("seconds", "expected"), [
    (0, "00:00:00,000"), (0.1254, "00:00:00,125"), (0.9996, "00:00:01,000"),
    (59.9996, "00:01:00,000"), (3599.9996, "01:00:00,000"), (360000, "100:00:00,000"),
])
def test_format_timestamp_rounds_across_unit_boundaries(seconds: float, expected: str) -> None:
    assert format_timestamp(seconds) == expected


def test_pronunciation_benchmark_counts_stress_and_ignores_whitespace(monkeypatch: pytest.MonkeyPatch) -> None:
    pronunciations = {"present": ["P", "EH1", "Z", "AH2", "AH0", " ", ""], "empty": []}
    monkeypatch.setattr("app.util.pacing_benchmark.get_g2p", lambda: pronunciations.__getitem__)
    assert benchmark_pronounce_word("present") == pytest.approx((2 * 65 + 130 + 105 + 70) / 1000)
    assert benchmark_pronounce_word("empty") == 0


def test_g2p_is_initialized_once_on_demand(monkeypatch: pytest.MonkeyPatch) -> None:
    fake_package = ModuleType("g2p_en")
    instances: list[object] = []

    def initialize() -> object:
        instance = object()
        instances.append(instance)
        return instance

    fake_package.__dict__["G2p"] = initialize
    monkeypatch.setitem(sys.modules, "g2p_en", fake_package)
    get_g2p.cache_clear()
    try:
        assert not instances
        first = get_g2p()
        assert get_g2p() is first
        assert instances == [first]
    finally:
        get_g2p.cache_clear()

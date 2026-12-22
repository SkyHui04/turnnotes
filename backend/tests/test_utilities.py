import sys
from types import ModuleType

import pandas as pd
import pytest
from pandas.testing import assert_series_equal

from app.core import get_g2p
from app.util.format import format_timestamp, format_timestamp_df
from app.util.pacing_benchmark import benchmark_pronounce_word


@pytest.mark.parametrize(("seconds", "expected"), [
    (0, "00:00:00,000"), (0.1254, "00:00:00,125"), (0.9996, "00:00:01,000"),
    (59.9996, "00:01:00,000"), (3599.9996, "01:00:00,000"), (360000, "100:00:00,000"),
])
def test_format_timestamp_rounds_across_unit_boundaries(seconds: float, expected: str) -> None:
    assert format_timestamp(seconds) == expected


@pytest.mark.parametrize(("seconds", "expected"), [
    pytest.param([0, 0.1254, 3661.007, 360000], [
        "00:00:00.000", "00:00:00.125", "01:01:01.007", "100:00:00.000",
    ], id="padding-and-large-hours"),
    pytest.param([0.9994, 0.9996], ["00:00:00.999", "00:00:01.000"], id="second-rollover"),
    pytest.param([59.9994, 59.9996], ["00:00:59.999", "00:01:00.000"], id="minute-rollover"),
    pytest.param([3599.9994, 3599.9996], ["00:59:59.999", "01:00:00.000"], id="hour-rollover"),
    pytest.param([0.0625, 0.1875], ["00:00:00.062", "00:00:00.188"], id="half-millisecond-ties"),
])
def test_format_timestamp_df_rounds_across_unit_boundaries(seconds: list[float], expected: list[str]) -> None:
    assert_series_equal(format_timestamp_df(pd.Series(seconds, dtype="float64")), pd.Series(expected))


def test_format_timestamp_df_preserves_series_labels() -> None:
    index = pd.Index([8, 3, 8], name="row")
    seconds = pd.Series([2.5, 0, 1.25], index=index, name="start")
    expected = pd.Series(["00:00:02.500", "00:00:00.000", "00:00:01.250"], index=index, name="start")
    assert_series_equal(format_timestamp_df(seconds), expected)


def test_format_timestamp_df_handles_empty_series() -> None:
    assert_series_equal(
        format_timestamp_df(pd.Series([], dtype="float64", name="start")),
        pd.Series([""], name="start").iloc[:0],
    )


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

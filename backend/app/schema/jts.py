from typing import Any

from pydantic import BaseModel


class JtsConfig(BaseModel):
    fast_pace_scaler: float = 0.5
    slow_pace_scaler: float = 1.5
    slower_pace_scaler: float = 2.0
    small_pause: float = 0.08
    long_pause: float = 0.2
    uncertainty_threshold: float = 0.025

    def model_post_init(self, context: Any) -> None:
        super().model_post_init(context)

        if self.fast_pace_scaler >= 1.0 or self.fast_pace_scaler < 0.:
            raise ValueError(f"fast_pace_scaler should be between 0.0 and 1.0, instead of: {self.fast_pace_scaler}")
        if self.slow_pace_scaler <= 1.0:
            raise ValueError(f"slow_pace_scaler should be more than 1.0, instead of: {self.slow_pace_scaler}")
        if self.slower_pace_scaler < self.slow_pace_scaler:
            raise ValueError(f"slower_pace_scaler should be more than slow_pace_scaler, instead of: {self.slower_pace_scaler}")
        if self.small_pause <= 0.:
            raise ValueError(f"small_pause should be non-negative, instead of: {self.small_pause}")
        if self.long_pause <= self.small_pause:
            raise ValueError(f"long_pause should be more than small_pause, instead of: {self.long_pause}")
        if self.uncertainty_threshold < 0. or self.uncertainty_threshold > 1.0:
            raise ValueError(f"uncertainty_threshold should be between 0.0 and 1.0, instead of: {self.uncertainty_threshold}")

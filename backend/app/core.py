from __future__ import annotations

from functools import cache
from pathlib import Path
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from g2p_en import G2p

PROJECT_DIR = Path(__file__).parents[2].resolve()
BACKEND_DIR = PROJECT_DIR / "backend"
DATA_DIR = PROJECT_DIR / "data"

UNKNOWN_SPEAKER = "UNKNOWN"
NO_SPEAKER = ""


@cache
def get_g2p() -> G2p:
    from g2p_en import G2p

    return G2p()

from app.core import get_g2p


def benchmark_pronounce_word(word: str) -> float:
    """Returns estimated pronunciation duration in seconds, assuming conversational American English (~150 WPM)."""
    phonemes = [p for p in get_g2p()(word) if p.strip()]

    total_ms = 0.0
    for p in phonemes:
        if p[-1] == '1':      # Primary stressed vowel
            total_ms += 130.0
        elif p[-1] == '2':    # Secondary stressed vowel
            total_ms += 105.0
        elif p[-1] == '0':    # Unstressed vowel
            total_ms += 70.0
        else:                 # Consonant
            total_ms += 65.0

    return total_ms / 1000.0

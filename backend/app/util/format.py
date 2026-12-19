def format_timestamp(seconds: float) -> str:
    total_ms = round(seconds * 1000)

    hours, remainder = divmod(total_ms, 3_600_000)
    minutes, remainder = divmod(remainder, 60_000)
    secs, ms = divmod(remainder, 1000)

    return f"{hours:02d}:{minutes:02d}:{secs:02d},{ms:03d}"

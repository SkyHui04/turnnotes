import pandas as pd


def format_timestamp(seconds: float) -> str:
    total_ms = round(seconds * 1000)

    hours, remainder = divmod(total_ms, 3_600_000)
    minutes, remainder = divmod(remainder, 60_000)
    secs, ms = divmod(remainder, 1000)

    return f"{hours:02d}:{minutes:02d}:{secs:02d},{ms:03d}"


def format_timestamp_df(seconds: pd.Series) -> pd.Series:
    total_ms = (seconds.astype("Float64").fillna(0) * 1000).round().astype("int")

    hours, remainder = total_ms // 3_600_000, total_ms % 3_600_000
    minutes, remainder = remainder // 60_000, remainder % 60_000
    secs, ms = remainder // 1000, remainder % 1000

    formatted = (
        hours.astype(str).str.zfill(2) + ':' +
        minutes.astype(str).str.zfill(2) + ':' +
        secs.astype(str).str.zfill(2) + '.' +
        ms.astype(str).str.zfill(3)
    )
    return formatted.where(seconds.notna())

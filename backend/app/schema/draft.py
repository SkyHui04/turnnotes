from typing import Literal

from pydantic import BaseModel

from app.schema.jts import JtsConfig
from app.schema.whisper import WhisperTranscript


class DraftRequest(BaseModel):
    whisper_transcript: WhisperTranscript
    notation: Literal["plain", "jts"]
    jts_config: JtsConfig | None = None

from typing import Literal

from pydantic import BaseModel

from app.schema.transcript import Transcript


class ExportRequest(BaseModel):
    transcript: Transcript
    format: Literal["txt", "md", "srt", "ttml", "csv", "tex"]
    include_timestamps: bool = False
    include_speaker_labels: bool = True

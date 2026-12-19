from fastapi import APIRouter, HTTPException, Response

from app.schema.draft import DraftRequest
from app.schema.export import ExportRequest
from app.schema.jts import JtsConfig
from app.schema.transcript import Transcript
from app.service.transcript_conversion import (
    compile_csv,
    compile_latex,
    compile_md,
    compile_srt,
    compile_ttml,
    compile_txt,
)
from app.service.transcript_preprocess.pretranscript import PreTranscript

router = APIRouter(prefix="/api/transcripts", tags=["transcripts"])


@router.post("/draft", summary="Create an editable draft", response_model=Transcript, responses={
    503: {"description": "The backend is missing pronunciation data."},
})
def create_draft(request: DraftRequest) -> Transcript:
    """Convert WhisperX JSON to an editable Simple or Jeffersonian transcript with timestamp anchors."""
    try:
        draft = PreTranscript.from_whisper(request.whisper_transcript)
    except LookupError as error:
        raise HTTPException(
            status_code=503,
            detail="The draft converter is missing language data. See docs/usage.md#missing-pronunciation-data.",
        ) from error
    if request.notation == "jts":
        return draft.build_jts(request.jts_config or JtsConfig())
    return draft.build_simple()


@router.post("/export", summary="Export a transcript", response_class=Response, responses={
    200: {
        "description": "The exported file, with its filename in Content-Disposition.",
        "content": {media_type: {"schema": {"type": "string"}} for media_type in (
            "text/plain", "text/markdown", "text/csv", "application/x-tex",
            "application/x-subrip", "application/ttml+xml",
        )},
    },
    422: {"description": "Invalid request or transcript boundaries unsuitable for the selected export."},
})
def export_transcript(request: ExportRequest) -> Response:
    """Export edited dialogue as TXT, Markdown, CSV, LaTeX, SRT, or TTML."""
    try:
        match request.format:
            case "txt":
                text = compile_txt(request.transcript, include_timestamps=request.include_timestamps)
                media_type = "text/plain"
            case "md":
                text = compile_md(request.transcript, include_timestamps=request.include_timestamps)
                media_type = "text/markdown"
            case "csv":
                text = compile_csv(request.transcript)
                media_type = "text/csv"
            case "tex":
                text = compile_latex(request.transcript)
                media_type = "application/x-tex"
            case "srt":
                text = compile_srt(request.transcript, include_speaker_labels=request.include_speaker_labels)
                media_type = "application/x-subrip"
            case "ttml":
                text = compile_ttml(request.transcript, include_speaker_labels=request.include_speaker_labels)
                media_type = "application/ttml+xml"
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error

    return Response(text, media_type=media_type, headers={
        "Content-Disposition": f'attachment; filename="transcript.{request.format}"',
    })

from fastapi import FastAPI

from app.api.transcripts import router as transcripts_router
from app.api.whisper import router as whisper_router

app = FastAPI(
    title="Turnnotes",
    description="Generate a transcript from a recording, create an editable draft, or export an edited transcript.",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
    swagger_ui_oauth2_redirect_url="/api/docs/oauth2-redirect",
)
app.include_router(transcripts_router)
app.include_router(whisper_router)

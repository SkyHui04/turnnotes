from fastapi.testclient import TestClient

from app.main import app


def test_app_generates_openapi_schema() -> None:
    response = TestClient(app).get("/api/openapi.json")
    assert response.status_code == 200
    schema = response.json()
    assert schema["info"]["title"] == "Turnnotes"
    post = schema["paths"]["/api/transcripts/draft"]["post"]
    request_ref = post["requestBody"]["content"]["application/json"]["schema"]["$ref"]
    response_ref = post["responses"]["200"]["content"]["application/json"]["schema"]["$ref"]
    assert request_ref == "#/components/schemas/DraftRequest"
    assert schema["components"]["schemas"][response_ref.rsplit("/", 1)[-1]]["title"] == "Transcript"


def test_openapi_describes_whisper_stream_and_export() -> None:
    paths = TestClient(app).get("/api/openapi.json").json()["paths"]
    whisper = paths["/api/transcripts/whisper"]["post"]
    assert "application/octet-stream" in whisper["requestBody"]["content"]
    assert "application/x-ndjson" in whisper["responses"]["200"]["content"]
    assert "error" in whisper["description"]
    assert "415" in whisper["responses"]
    export = paths["/api/transcripts/export"]["post"]
    assert "text/csv" in export["responses"]["200"]["content"]

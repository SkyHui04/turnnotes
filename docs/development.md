# Development

Follow [Getting started](../README.md#getting-started) for the local setup. `frontend/` contains the React, TypeScript, and Tailwind CSS app. `backend/` contains the Python 3.12 FastAPI app.

Vite forwards `/api` requests from port 5173 to FastAPI on port 8001. The interactive API reference is at <http://127.0.0.1:5173/api/docs>, and the OpenAPI schema is at <http://127.0.0.1:5173/api/openapi.json>. Run `npm run dev:web` or `npm run dev:api` to start either process on its own.

## Checks

From the repository root:

```sh
uv --directory backend run --locked ruff check .
uv --directory backend run --locked pyright
npm test
npm test --workspace frontend
npm run build
```

Open the repository root in VS Code and install the recommended Ruff and Python extensions. Ruff shows lint diagnostics as you edit and applies safe fixes on save. Pyright runs separately in CI. CI also checks the generated schema, runs the test suites, and builds the frontend. The hosted workflow currently runs on macOS; the example transcription workflow has also been smoke-tested on Apple Silicon macOS.

The frontend browser tests use Playwright and start their own Vite server on port 5174. They run in CI and do not require the backend. From the repository root, install headless Chromium and run the tests with:

```sh
npm exec --workspace frontend -- playwright install --only-shell chromium
npm run test:browser --workspace frontend
```

The backend tests use deterministic pronunciation data and mock speech inference. For branch coverage, run:

```sh
uv --directory backend run pytest --cov=app --cov=scripts.export_schema --cov-branch --cov-report=term-missing
```

## Shared TypeScript types

After changing a shared model under `backend/app/schema/`, run `npm run generate:types` and include the updated `frontend/src/types/schema/index.ts`. The generator discovers Pydantic classes defined in that package, so new models don't need registration. The output reflects the input schema, so fields with defaults can be optional. Use `import type` from the generated module.

## Frontend organization

`frontend/src/features/` is organized by feature, then by responsibility: `components/` for UI, `model/` for types and rules, `api/` for requests, and `storage/` for local files and remembered handles. Nest components used only by one part of a feature beneath that part. Use `frontend/src/hooks/` for reusable hooks, `frontend/src/shared/` for feature-independent UI and utilities, and `frontend/src/app/` for workspace layout and navigation. Use relative imports within a component group and `@/` across the `frontend/src/` tree.

## Jeffersonian draft markers

Automatic word markers are defined in `DEFAULT_MARKER_RULES` in [`jts_rendering.py`](../backend/app/service/transcript_preprocess/jts_rendering.py). A rule supplies a word predicate, opening and closing marks, and a priority. Lower numbers wrap higher numbers; ties follow declaration order. The renderer closes and reopens crossing spans to keep them balanced.

`minimum_run` sets how many consecutive matching words are needed for a span. Visible pauses break runs; omitted pauses do not. `short_run` can supply per-word text for shorter runs, as the slow rule does with colon lengthening. To add a marker based on a new measurement, make that measurement available on the word data before writing the predicate. For example, Whisper word data currently does not include measured loudness. Add exact-output tests in `backend/tests/test_presegment.py` when changing the rules.

## Before a public release

- Review the exact files staged for publication and scan for credentials and private data. If publishing existing history, scan that too. Exclude private recordings, projects, caches, and screenshots; use the redistributable [example project](../example/) for public screenshots and samples. Rotate credentials if they were exposed.
- Follow the README in a clean checkout. Generate a real transcript without a token, create and edit a draft, save and reopen the project, and export subtitles. Test optional diarization separately with an account that has accepted the model conditions.

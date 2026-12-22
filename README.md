<a id="readme-top"></a>

<div align="center">
  <img src="frontend/public/favicon.svg" alt="" width="64" height="64">
  <h1>Turnnotes</h1>
  <p>Transcribe, review, and annotate recordings in your browser.</p>
  <p><a href="example/">Try the example project</a> · <a href="docs/usage.md">Read the user guide</a></p>
</div>

<details>
  <summary>Table of contents</summary>

- [About the project](#about-the-project)
  - [Built With](#built-with)
- [Getting started](#getting-started)
- [Usage](#usage)
- [Data privacy](#data-privacy)
- [License](#license)
- [Acknowledgments](#acknowledgments)
</details>

## About the project

Turnnotes is a local workspace for linguists doing discourse or conversation analysis. Start with an automatic draft or a blank transcript, review it against the recording, and keep observations about speech, gestures, or edits alongside the dialogue.

[![The Turnnotes transcript editor showing audio playback, speaker labels, and annotation columns in the Apollo 11 example](example/editor-preview.png)](example/)

### Built With

* **Frontend Development**
  * [![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)](https://react.dev/)
  * [![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
  * [![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-0F172A?logo=tailwindcss&logoColor=38BDF8)](https://tailwindcss.com/)
  * [![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
* **Backend Development**
  * [![Python](https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=white)](https://www.python.org/)
  * [![FastAPI](https://img.shields.io/badge/FastAPI-007F73?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)

See the [architecture diagram](docs/development.md#architecture-diagram) for how the browser workspace and backend fit together.

## Getting started

Install [Node.js](https://nodejs.org/) 22.12 or later and [uv](https://docs.astral.sh/uv/getting-started/installation/). Install [FFmpeg](https://ffmpeg.org/download.html) and add it to your PATH if you want to generate transcripts.

Download or clone this repository. Open a terminal in its folder and run:

```sh
npm ci
uv sync --locked --project backend
npm run dev
```

Open <http://127.0.0.1:5173>. Press Ctrl+C in the terminal to stop the app. The first transcription may need internet access to download models. Automatic speaker identification is optional and requires [separate diarization setup](docs/diarization.md).

## Usage

- **Start a transcript:** Generate a draft from a recording, import an existing transcript, or start with a blank project.
- **Review and annotate:** Listen or watch alongside your transcript, adjust timestamp anchors, and edit speaker labels, notes, and Jeffersonian notation.
- **Save and export:** Reopen a saved project to continue editing, or export the transcript as text, a table, or subtitles.

Follow the [user guide](docs/usage.md) or try the [Apollo 11 example project](example/). The example opens without running transcription or setting up diarization.

## Data privacy

Turnnotes runs locally by default. Playback reads the recording from your device. Generating a transcript sends a temporary copy to the Turnnotes backend on your machine, where speech processing takes place. Generated transcripts are cached on disk, and saved project files can contain transcript text and notes. See [Data storage and retention](docs/data-storage.md) for what is kept, how to remove it, and which features make network requests.

## License

Turnnotes source code is available under the [MIT License](LICENSE). See [third-party licenses](docs/third-party-licenses.md) for dependencies and models, and [the example credits](example/#recording-source-and-rights) for the Apollo 11 recording.

## Acknowledgments

- [WhisperX](https://github.com/m-bain/whisperX) for transcription and word alignment, and [pyannoteAI](https://huggingface.co/pyannote/speaker-diarization-community-1) for optional speaker identification.
- NASA for the Apollo 11 recording used in the example.
- [Best README Template](https://github.com/othneildrew/Best-README-Template) for the README structure.

<p align="right"><a href="#readme-top">Back to top</a></p>

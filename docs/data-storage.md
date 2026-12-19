# Data storage and retention

Turnnotes runs locally by default. Playback reads the file on your device. Generating a transcript sends that file to the Turnnotes backend, which runs inference on its own machine. The development servers listen only on loopback. The app does not provide authentication or an upload size limit for a public deployment.

| Data | Where and for how long | How to remove it |
| --- | --- | --- |
| Original recording | The location you selected. A project can retain its filename and reference, but does not embed the recording. | Manage the original through your file manager. Detaching it in Turnnotes only removes the reference from the current project. |
| Temporary recording copy | The backend’s OS temporary directory, with a `turnnotes-media-` prefix. Normally removed after the upload or transcription job finishes or fails. A browser disconnect does not stop a queued or running job; an abrupt backend shutdown can leave a copy behind. | With the backend stopped, remove leftover files with that prefix from its temporary directory. |
| Generated transcript cache | `data/whisper-cache/` by default, or the backend’s `TURNNOTES_WHISPER_CACHE` directory. Generated transcript text, timings, and any speaker labels persist across restarts without automatic expiry. The same recording and settings can reuse a finished result. | Stop the backend and delete the relevant entries or clear the cache folder. This does not affect saved projects or exports. |
| Unsaved edits and browser access | The open page holds the working project until you save it. A browser that can restore a previously remembered media handle also needs permission to read the file. Browser site data and permissions can outlive a session. | Save edits you want to keep. Close the page to discard the unsaved working state; use browser settings to clear site data and revoke file access separately. |
| Project ZIPs and exports | Files in your download or chosen save location. A ZIP can include edited text, timestamps, speakers, notes, a recording reference, and the machine-generated draft. Export formats preserve different fields. | Delete the downloaded files and any copies or backups separately. Clearing the browser or transcript cache does not delete them. |
| Model files and credentials | Hugging Face and PyTorch keep model files in their own caches. An optional Hugging Face login is stored outside the app; an environment token may instead be stored in a local `.env` file or service configuration. | Clear the appropriate model cache if needed. Run `uv --directory backend run --locked hf auth logout` for a saved login, remove environment overrides, or revoke the token on Hugging Face. |

## Network requests

- Initial setup downloads software dependencies. Generating a transcript may download speech and alignment models. Draft creation can also use and download separate NLTK resources; see [pronunciation data setup](usage.md#missing-pronunciation-data).
- [Diarization setup](diarization.md) uses Hugging Face for authentication and model downloads. Hugging Face does not receive the recording for inference.
- Turnnotes sets `PYANNOTE_METRICS_ENABLED=0` by default before loading the speech libraries. If the backend operator explicitly enables it, pyannote can report usage metadata, including recording duration and speaker count settings, with its telemetry. This is separate from network requests for model files.

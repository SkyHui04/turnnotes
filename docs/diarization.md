# Set up speaker diarization

Diarization estimates who spoke when. Turnnotes uses [pyannote Community-1](https://huggingface.co/pyannote/speaker-diarization-community-1) for this optional step. Transcription without diarization does not require a Hugging Face account or token.

1. Sign in to Hugging Face and accept the access conditions on the [Community-1 model page](https://huggingface.co/pyannote/speaker-diarization-community-1).
2. With the same account, [create a read token](https://huggingface.co/settings/tokens). For a fine-grained token, grant it read access to the gated model.
3. From the repository root, log in as the same operating system user that runs Turnnotes. Paste the token at the prompt. If asked whether to add it to Git credentials, choose **No**. If that user is already logged in with access, skip the login.

   ```sh
   uv --directory backend run --locked hf auth login
   ```

   Verify access by downloading the model’s small configuration file:

   ```sh
   uv --directory backend run --locked hf download pyannote/speaker-diarization-community-1 config.yaml
   ```

4. In **Media upload**, enable **Identify speakers (diarization)** and generate the transcript. Leave both speaker bounds blank for automatic counting, or set both to the same number if you know the exact count. Review and correct the resulting labels in the editor.

## Use an environment token instead

Set `pyannote_read_token` (see [`.env.example`](../.env.example)) or `HF_TOKEN` in the backend environment. An environment token overrides the saved login, and `pyannote_read_token` takes precedence if both are set. If you put the token in a root `.env` file, restart the app from the repository root with:

```sh
UV_ENV_FILE="$PWD/.env" npm run dev
```

If the token is exported in your shell or configured in the backend’s service environment, a `.env` file is unnecessary. If Hugging Face denies access, check which credential the backend is using and confirm that the account associated with that credential accepted the model’s access conditions.

See [Data storage and retention](data-storage.md) for credentials, model downloads, and telemetry.

# Third-party licenses

Turnnotes is distributed as source under [MIT](../LICENSE). The example recording has its [own rights statement](../example/#recording-source-and-rights). The repository does not bundle dependency distributions, FFmpeg executables, model weights, or pronunciation data. Installing or downloading those components separately does not change their terms. Review upstream notices again before shipping an installer, container, bundled frontend distribution, or packaged models.

## Libraries and tools

| Components | Upstream license |
| --- | --- |
| WhisperX | [BSD-2-Clause](https://github.com/m-bain/whisperX/blob/main/LICENSE) |
| faster-whisper, CTranslate2, pyannote.audio, FastAPI, Pydantic, markdown-it-py | MIT |
| Uvicorn, Pandas, Jinja2, ipykernel | BSD-3-Clause |
| g2p-en, Hugging Face Hub, NLTK | Apache-2.0 |
| React, React DOM, markdown-it, fflate, Vite, Tailwind CSS | MIT |
| idb-keyval, TypeScript | Apache-2.0 |
| Lucide React | ISC; upstream includes [other notices for inherited artwork](https://github.com/lucide-icons/lucide/blob/main/LICENSE) |
| FFmpeg, installed separately | [LGPL-2.1-or-later by default, GPL for builds with GPL components](https://ffmpeg.org/legal.html). Check the specific build if distributing FFmpeg. |

The lockfiles record the installed versions and transitive dependencies. For redistribution, consult the license and notice files in the exact versions shipped, including platform-specific libraries.

## Speech models and language data

- **Transcription:** The default [Systran faster-whisper `small.en` model](https://huggingface.co/Systran/faster-whisper-small.en), the other Systran Whisper and Distil-Whisper variants exposed by Turnnotes, [Distil-Whisper 3.5](https://huggingface.co/distil-whisper/distil-large-v3.5-ct2), and the [Turbo conversion](https://huggingface.co/mobiuslabsgmbh/faster-whisper-large-v3-turbo) declare MIT on their model cards.
- **Diarization:** [Speaker Diarization Community-1 by pyannoteAI](https://huggingface.co/pyannote/speaker-diarization-community-1) is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Its Hugging Face download requires separately accepting the access conditions.
- **Voice activity detection:** WhisperX’s default pyannote VAD loads `whisperx/assets/pytorch_model.bin` from the installed WhisperX package. WhisperX is BSD-2-Clause, but this review did not establish a separate license for that specific checkpoint. Turnnotes does not redistribute it; verify the checkpoint’s terms with upstream before repackaging it.
- **Torchaudio alignment:** WhisperX uses `WAV2VEC2_ASR_BASE_960H` for English and `VOXPOPULI_ASR_BASE_10K_{FR,DE,ES,IT}` for French, German, Spanish, and Italian. Consult the [Torchaudio pipeline documentation](https://docs.pytorch.org/audio/stable/pipelines.html) for the corresponding weights and upstream datasets; the Torchaudio code license alone does not establish a license for each checkpoint.
- **NLTK resources:** NLTK lists both English averaged perceptron tagger packages as [MIT](https://github.com/nltk/nltk_data/blob/gh-pages/DATASET-LICENSES.md#mit-license). The [CMU Pronouncing Dictionary 0.6 package metadata](https://github.com/nltk/nltk_data/blob/gh-pages/packages/corpora/cmudict.xml) permits research and commercial use and requests acknowledgment of Carnegie Mellon University.

### Hugging Face alignment models

WhisperX selects a separate alignment model for some detected languages. The [WhisperX 3.8.6 mapping](https://github.com/m-bain/whisperX/blob/v3.8.6/whisperx/alignment.py) lists the exact model IDs. The model-card review found:

| Declared terms | Language codes |
| --- | --- |
| Apache-2.0 | `ar`, `ca`, `cs`, `el`, `eu`, `fa`, `fi`, `hu`, `id`, `ja`, `ka`, `ko`, `lv`, `ml`, `nl`, `nn`, `no`, `pl`, `pt`, `ro`, `ru`, `sk`, `sl`, `te`, `tl`, `uk`, `ur`, `zh` |
| CC BY 4.0 | `tr` |
| CC0 1.0 | `sv` |
| CC BY-NC 4.0 | `vi` ([model card](https://huggingface.co/nguyenvulebinh/wav2vec2-base-vi-vlsp2020)); do not use this alignment model commercially without separate permission. |
| Custom terms | `da` ([model card and Danish Parliament terms](https://huggingface.co/saattrupdan/wav2vec2-xls-r-300m-ftspeech)); review the linked terms for your use. |
| No declared license found | `he`, `hi`, `hr`, `gl`; verify permission with the model publisher before relying on these models. |

Model cards can change and a missing license is not permission. The optional model terms do not change the license of Turnnotes or of the other components.

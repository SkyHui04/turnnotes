export default function DiarizationGuide() {
  return (
    <details open>
      <summary>Hugging Face setup required for diarization</summary>
      <ol className="my-2 list-decimal space-y-1 pl-5 text-sm [&_a]:text-teal-800 [&_a]:underline">
        <li>Sign in to Hugging Face and accept the user conditions for
          {' '}<a href="https://huggingface.co/pyannote/speaker-diarization-community-1" target="_blank" rel="noreferrer">pyannote/speaker-diarization-community-1</a>.
        </li>
        <li><a href="https://huggingface.co/settings/tokens" target="_blank" rel="noreferrer">Create a read token</a> with that same account.</li>
        <li>On the machine running the backend, run <code>uv --directory backend run --locked hf auth login</code> from the project root. An existing login works too.</li>
      </ol>
      <p>To use an environment token instead, set <code>pyannote_read_token</code> or <code>HF_TOKEN</code> on the backend. See the README for <code>.env</code> setup.</p>
      <p>Hugging Face supplies the model files. Your recording is processed on the Turnnotes server.</p>
    </details>
  )
}

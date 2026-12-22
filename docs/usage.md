# Using Turnnotes

Follow the [setup instructions](../README.md#getting-started), or open the [example project](../example/) to try the editor without generating a transcript.

## Start a transcript

Start with a blank project, open a transcript JSON or saved project ZIP, or generate a draft:

1. In **Media upload**, pick or drop a local audio or video file. For playback alone, skip to **Transcript editor**. To transcribe, install FFmpeg on the backend machine and make sure `ffmpeg` is on its PATH.
2. Under **Whisper model settings**, keep the defaults (`small.en`, CPU, `int8`, batch size `4`) or select other settings. Use a multilingual model for non-English speech; leave language on **Auto** or provide a code such as `es`. CUDA requires a compatible NVIDIA setup. Reduce the batch size if you run out of memory.
3. Optionally select **Identify speakers (diarization)** after [setting it up](diarization.md). Select **Generate Whisper transcript**. Progress percentages apply to the current step; steps without measured progress show an indeterminate bar. Diarization can take twice the recording length or longer. You can switch workspace tabs, but keep the page open to receive the result.
4. **Download Whisper JSON** saves the machine output. Select **Use in draft creation**, or import an existing WhisperX JSON under **Draft creation**. Choose **Simple** or **Jeffersonian**, select **Generate draft**, then review the preview before selecting **Use draft in editor**. Applying it replaces the working transcript, with confirmation if you already have edits.

An automatic draft is provisional. Check the speaker labels, timestamps, pauses, and other notation against the recording. Jeffersonian drafts use available word alignment and the selected pause thresholds. Segments without word timings retain their text and segment anchors without invented timing marks. Missing overlap marks do not establish that no speech overlapped.

Some language-specific word alignment models have their own usage restrictions. Check the [alignment model terms](third-party-licenses.md#hugging-face-alignment-models) for the language you plan to transcribe.

### Missing pronunciation data

If draft conversion reports missing NLTK data, install the pronunciation resources from the repository root:

```sh
uv --directory backend run python -m nltk.downloader cmudict averaged_perceptron_tagger averaged_perceptron_tagger_eng
```

## Review and annotate

- **Playback:** Play alongside your transcript and use jump buttons or anchors to seek. Drag the divider to adjust the player width; pause before editing.
- **Timeline:** **Compact** hides anchors; **Timeline** lets you view and edit them. A line’s grabber moves the line without moving anchors (arrow keys work too). Anchors display as `HH:MM:SS.cc`. Use **−/+** or the arrow keys to adjust by 0.01 seconds, Shift for one-second steps, or Page Up/Down for one-minute steps.
- **Copy table:** Use the copy button in the transcript toolbar to copy the current view as an HTML table and tab-separated plain text. The copy includes speaker names, transcript text, note columns, and anchors shown in Timeline. Use **Save project** to keep editable project data and settings.
- **Editing:** Select a row to show its controls, or press Esc to deselect. The eraser (**Clear active text field**) empties the speech or note field you’re editing while leaving the rest of the row intact. Insert a segment or anchor below the selected row, or at the end if no row is selected. Enter splits a speech line and leaves notes on the first part; Shift+Enter inserts a newline. **JTS symbols** inserts marks at the caret. **Format segment** opens a Write/Preview panel for Markdown and inline formatting. Split outside formatting, and set both segments to the same format before combining.
- **Speakers and notes:** Use **Manage speakers** to rename speakers and reassign segments, and **Manage note columns** to create fields for observations such as gestures, on-screen text, or cuts. Hidden fields with saved notes can be shown again.

## Save, reopen, and export

**Save project** downloads a ZIP with project metadata, the edited transcript, and the Whisper source if one was selected for draft creation. **Open project** opens the ZIP directly. Reselect the original media file if the browser cannot restore access to it; the ZIP does not contain the recording. See [Data storage and retention](data-storage.md) for what persists.

| Format | What you get |
| --- | --- |
| JSON | Editable speakers, rows, anchors, and notes. Reopen it as a standalone transcript. Use a project ZIP to also keep the media reference, draft source, and project settings. |
| Markdown and TXT | Dialogue and speaker names with optional anchors; no notes. Markdown preserves supported inline formatting, including underline where the renderer allows it. TXT strips styling from Markdown segments and leaves plain segments literal. |
| CSV and LaTeX | One row per content segment, with the speaker name, nearest preceding/following anchors as `start`/`end` timestamps formatted as `HH:MM:SS.mmm`, and a column per saved note field. Missing boundaries are blank; non-text note values are serialized as JSON. Standalone anchor rows and speaker IDs are omitted. CSV uses visible text. LaTeX keeps supported styling and line breaks. Include the fragment with `\input{transcript.tex}` and `booktabs`; use XeLaTeX or LuaLaTeX and a compatible font for Unicode transcription marks. |
| SRT and TTML1 | Timed cues from the lines between consecutive anchors. Both omit notes, inline styling, and empty intervals. **Include inline speaker labels** adds `[Speaker name]` to assigned lines. TTML1 also includes speaker agents independently of inline labels. Add or correct anchors when a cue lacks a boundary or cannot be represented at millisecond precision. |

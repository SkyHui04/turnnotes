# Example project: Apollo 11 launch-day communications

This Turnnotes example uses a two-minute recording of Apollo 11 radio traffic relayed through the Canary Islands tracking station. It shows how to follow a recording alongside a transcript, inspect timestamp anchors, add notes, and export your work.

The saved project and exports demonstrate the app. The wording, speaker labels, timestamps, and Jeffersonian notation have not been fully verified; treat them as a draft for editing practice rather than a transcript ready for analysis.

## Open the example

1. Start Turnnotes using the instructions in the [main README](../README.md#getting-started).
2. Select **Open project** and choose [turnnotes-project-v0.zip](saves/turnnotes-project-v0.zip). Open the ZIP as-is; there’s no need to extract it or generate a new Whisper transcript.
3. Go to **Media upload**, select **Reselect media**, and choose the [Apollo 11 recording](media/Apollo_11_launch_day_communication_relayed_through_Canary_Station.ogg). The project ZIP stores a reference to the recording, so the audio is supplied separately.
4. Open **Transcript editor** and play the recording. Switch to **Timeline** to see how the timestamp anchors line up with the audio.

## Example exports

| File | What it shows |
| --- | --- |
| [Markdown](exports/transcript_markdown.md) | A readable transcript with speaker labels and inline formatting. |
| [CSV](exports/transcript_csv.csv) | Transcript rows with speaker labels, start and end times, and a comment column. |
| [LaTeX](exports/transcript_latex.tex) | The table fragment exported by Turnnotes. |
| [Compiled PDF](exports/transcript_latex_compiled.pdf) | The rendered LaTeX table. The PDF was compiled separately from the `.tex` export for this example. |

**Opening the CSV in Excel:** Opening the file directly can cause Excel to interpret a pause mark such as `(0.5)` as a number. Instead, use **Data → From Text/CSV → Transform Data** to open Power Query. Remove the automatic **Changed Type** step if present, set the `line` column to **Text**, then load the data. You can still set `start` and `end` to numeric types separately.

## Recording source and rights

- **Recording:** [Apollo 11 launch day communication relayed through Canary Station](https://commons.wikimedia.org/wiki/File:Apollo_11_launch_day_communication_relayed_through_Canary_Station.ogg), NASA, 2:02. Wikimedia Commons identifies the recording as **public domain in the United States** as a NASA work.
- **Reference:** The [Apollo Flight Journal’s launch-day transcript](https://apollojournals.org/afj/ap11fj/02earth-orbit-tli.html) identifies the voices of Neil Armstrong and Michael Collins aboard Apollo 11 and Bruce McCandless at Mission Control. The journal uses mission elapsed time; the example project uses positions within the clip.

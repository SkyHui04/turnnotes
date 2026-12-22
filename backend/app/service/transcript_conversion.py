import json
import re
from collections.abc import Iterator
from html import escape
from math import isfinite
from typing import Literal, cast
from xml.etree import ElementTree as ET

import pandas as pd

from app.core import NO_SPEAKER
from app.schema.transcript import ContentSegment, Transcript
from app.service.transcript_markdown import (
    escape_markdown,
    export_markdown,
    latex_cell,
    markdown_to_text,
)
from app.util.format import format_timestamp, format_timestamp_df


def _plain_line(segment: ContentSegment) -> str:
    return markdown_to_text(segment.line) if segment.text_format == "markdown" else segment.line


def compile_txt(transcript: Transcript, *, include_timestamps: bool = False) -> str:
    result = ""

    for segment in transcript.segments:
        if segment.segment_type == "anchor":
            if include_timestamps:
                result += f" >> {format_timestamp(segment.timestamp)}\n"
        elif segment.segment_type == "line":
            text = _plain_line(segment)
            if segment.speaker_id == NO_SPEAKER:
                result += f"        {text}\n" if text.strip() else ""
            else:
                speaker = transcript.speakers.get(segment.speaker_id)
                speaker_name = speaker.name if speaker else segment.speaker_id
                result += f"{speaker_name}:  {text}\n"
        else:
            raise ValueError(f"Unknown segment type: {segment.segment_type}")

    return result


def compile_md(transcript: Transcript, *, include_timestamps: bool = False) -> str:
    paragraphs = []
    for segment in transcript.segments:
        if segment.segment_type == "anchor":
            if include_timestamps:
                paragraphs.append(f"`{format_timestamp(segment.timestamp)}`")
        elif segment.line.strip():
            text = export_markdown(segment.line) if segment.text_format == "markdown" else escape_markdown(segment.line)
            speaker = _speaker_name(transcript, segment.speaker_id)
            paragraphs.append(f"**{escape_markdown(speaker)}:** {text}" if speaker else text)
    return "\n\n".join(paragraphs) + "\n" if paragraphs else ""


def _compile_pandas(transcript: Transcript, *, line_type: Literal["plain", "markdown", "latex"], format_timestamp: bool) -> pd.DataFrame:
    anchors = (segment.timestamp for segment in transcript.segments if segment.segment_type == "anchor")
    start, end = None, next(anchors, None)
    rows = []
    note_columns: dict[str, None] = {}
    for segment in transcript.segments:
        if segment.segment_type == "anchor":
            start, end = end, next(anchors, None)
            continue

        markdown = segment.text_format == "markdown"
        match line_type:
            case "plain":
                line = _plain_line(segment)
            case "markdown":
                line = export_markdown(segment.line) if markdown else escape_markdown(segment.line)
            case "latex":
                line = latex_cell(segment.line, markdown=markdown)
        notes = {
            f"note:{field}": value if isinstance(value, str) else json.dumps(value, ensure_ascii=False)
            for field, value in segment.metadata.items()
        }
        note_columns.update(dict.fromkeys(notes))
        rows.append({"speaker": _speaker_name(transcript, segment.speaker_id), "line": line,
                     "start": start, "end": end, **notes})

    df = pd.DataFrame(rows, columns=["speaker", "line", "start", "end", *note_columns], dtype=object)

    if format_timestamp:
        # The fixed boundary columns are unique; note columns are prefixed with "note:".
        for column in ("start", "end"):
            df[column] = format_timestamp_df(cast(pd.Series, df[column]))

    return df


def compile_latex(transcript: Transcript) -> str:
    df = _compile_pandas(transcript, line_type="latex", format_timestamp=True)
    for column in df.columns.drop("line"):
        df[column] = df[column].map(lambda value: latex_cell(str(value)), na_action="ignore")
    # A leading '[' or '*' in the first cell could be read as part of the previous row's \\.
    df["speaker"] = df["speaker"].map(lambda speaker: "{" + speaker + "}")
    df = df.rename(columns=latex_cell)
    return df.to_latex(index=False, escape=False, na_rep="")


def compile_csv(transcript: Transcript) -> str:
    return _compile_pandas(transcript, line_type="plain", format_timestamp=True).to_csv(index=False, lineterminator="\r\n")


def _speaker_name(transcript: Transcript, speaker_id: str) -> str:
    if speaker_id == NO_SPEAKER:
        return ""
    speaker = transcript.speakers.get(speaker_id)
    return speaker.name if speaker else speaker_id


def _timed_cues(transcript: Transcript) -> Iterator[tuple[str, str, list[ContentSegment]]]:
    start: float | None = None
    lines: list[ContentSegment] = []
    for row, segment in enumerate(transcript.segments, start=1):
        if segment.segment_type == "anchor":
            end = segment.timestamp
            if not isfinite(end * 1000) or end < 0:
                raise ValueError(f"Anchor on row {row} must have a finite, nonnegative timestamp.")
            if start is not None and end <= start:
                raise ValueError(f"Anchor on row {row} must come after the preceding anchor.")
            if lines and start is not None:
                begin_time, end_time = format_timestamp(start), format_timestamp(end)
                if begin_time == end_time:
                    raise ValueError(f"The cue ending on row {row} is too short to represent at millisecond precision.")
                yield begin_time, end_time, lines
                lines = []
            start = end
        elif _plain_line(segment).strip():
            if start is None:
                raise ValueError(f"Add a timestamp anchor before the text on row {row}.")
            lines.append(segment)
    if lines:
        raise ValueError("Add a closing timestamp anchor after the last line to export timed text.")


def _subtitle_lines(transcript: Transcript, segment: ContentSegment, include_speaker_labels: bool) -> list[str]:
    lines = [line for line in _plain_line(segment).strip().splitlines() if line.strip()]
    if include_speaker_labels and segment.speaker_id != NO_SPEAKER:
        name = " ".join(_speaker_name(transcript, segment.speaker_id).split()) or " ".join(segment.speaker_id.split())
        if name:
            lines[0] = f"[{name}] {lines[0]}"
    return lines


def compile_srt(transcript: Transcript, *, include_speaker_labels: bool = True) -> str:
    cues = []
    for index, (begin, end, segments) in enumerate(_timed_cues(transcript), start=1):
        text = "\n".join(escape(line, quote=False) for segment in segments
                         for line in _subtitle_lines(transcript, segment, include_speaker_labels))
        cues.append(f"{index}\n{begin} --> {end}\n{text}\n\n")
    return "".join(cues)


def _ttml_text(text: str) -> str:
    if any((ord(char) < 32 and char not in "\t\n\r") or "\ud800" <= char <= "\udfff" or char in "\ufffe\uffff" for char in text):
        raise ValueError("Subtitle text contains a character that TTML cannot represent.")
    return text


def _add_ttml_agents(root: ET.Element, transcript: Transcript) -> dict[str, str]:
    speaker_ids = dict.fromkeys(transcript.speakers)
    speaker_ids.update(dict.fromkeys(
        segment.speaker_id for segment in transcript.segments if segment.segment_type == "line"
    ))
    speaker_ids.pop(NO_SPEAKER, None)
    if not speaker_ids:
        return {}

    metadata = ET.SubElement(ET.SubElement(root, "head"), "metadata")
    reserved_ids = {speaker_id for speaker_id in speaker_ids if re.fullmatch(r"[A-Za-z_][A-Za-z0-9_.-]*", speaker_id)}
    used_ids = reserved_ids.copy()
    agents = {}
    for speaker_id in speaker_ids:
        agent_id = speaker_id
        if speaker_id not in reserved_ids:
            agent_id = "speaker_" + re.sub(r"[^A-Za-z0-9_.-]", "_", speaker_id)
            while agent_id in used_ids:
                agent_id += "_"
            used_ids.add(agent_id)
        agent = ET.SubElement(metadata, "ttm:agent", {"xml:id": agent_id, "type": "person"})
        ET.SubElement(agent, "ttm:name").text = _ttml_text(_speaker_name(transcript, speaker_id) or speaker_id)
        agents[speaker_id] = agent_id
    return agents


def _write_ttml_lines(element: ET.Element, lines: list[str]) -> None:
    element.text = _ttml_text(lines[0])
    for line in lines[1:]:
        ET.SubElement(element, "br").tail = _ttml_text(line)


def compile_ttml(transcript: Transcript, *, include_speaker_labels: bool = True) -> str:
    root = ET.Element("tt", {
        "xmlns": "http://www.w3.org/ns/ttml", "xmlns:ttm": "http://www.w3.org/ns/ttml#metadata", "xml:lang": "und",
    })
    agents = _add_ttml_agents(root, transcript)
    container = ET.SubElement(ET.SubElement(root, "body"), "div")
    for begin, end, segments in _timed_cues(transcript):
        cue = ET.SubElement(container, "p", {
            "begin": begin.replace(",", "."), "end": end.replace(",", "."), "xml:space": "preserve",
        })
        speaker_ids = {segment.speaker_id for segment in segments}
        if len(speaker_ids) == 1:
            agent_id = agents.get(segments[0].speaker_id)
            if agent_id is not None:
                cue.set("ttm:agent", agent_id)
            _write_ttml_lines(cue, [line for segment in segments
                                   for line in _subtitle_lines(transcript, segment, include_speaker_labels)])
        else:
            for index, segment in enumerate(segments):
                if index:
                    ET.SubElement(cue, "br")
                agent_id = agents.get(segment.speaker_id)
                span = ET.SubElement(cue, "span", {"ttm:agent": agent_id} if agent_id is not None else {})
                _write_ttml_lines(span, _subtitle_lines(transcript, segment, include_speaker_labels))
    return ET.tostring(root, encoding="utf-8", xml_declaration=True).decode("utf-8") + "\n"

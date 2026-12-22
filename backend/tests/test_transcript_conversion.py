import csv
from io import StringIO
from xml.etree import ElementTree as ET

import pytest

from app.schema.transcript import (
    AnchorSegment,
    ContentSegment,
    Segment,
    Speaker,
    Transcript,
)
from app.service.transcript_conversion import (
    compile_csv,
    compile_latex,
    compile_srt,
    compile_ttml,
    compile_txt,
)


def test_compile_txt_formats_speakers_and_omits_blank_unassigned_lines() -> None:
    transcript = Transcript(
        speakers={"A": Speaker(speaker_id="A", name="Ana", avg_relative_word_duration=1)},
        segments=[
            AnchorSegment(timestamp=1.25),
            ContentSegment(speaker_id="A", line="Hello.", metadata={"gesture": "wave"}),
            ContentSegment(speaker_id="missing", line="There.", metadata={}),
            ContentSegment(speaker_id="", line="(.)", metadata={}),
            ContentSegment(speaker_id="", line="   ", metadata={}),
            AnchorSegment(timestamp=2),
        ],
    )
    spoken = "Ana:  Hello.\nmissing:  There.\n        (.)\n"
    assert compile_txt(transcript) == spoken
    assert compile_txt(transcript, include_timestamps=True) == f" >> 00:00:01,250\n{spoken} >> 00:00:02,000\n"


def test_compile_txt_empty_transcript() -> None:
    assert compile_txt(Transcript(speakers={}, segments=[])) == ""


@pytest.fixture
def timed_transcript() -> Transcript:
    return Transcript(speakers={"A": Speaker(speaker_id="A", name="Ana", avg_relative_word_duration=1)}, segments=[
        AnchorSegment(timestamp=1.25),
        ContentSegment(speaker_id="A", line="hi <there> & all\n\nagain", metadata={"gesture": "wave, then point"}),
        ContentSegment(speaker_id="B", line="yes", metadata={"event": {"visible": True}}),
        AnchorSegment(timestamp=2),
        ContentSegment(speaker_id="", line=" ", metadata={"gesture": "cut"}),
        AnchorSegment(timestamp=3),
        ContentSegment(speaker_id="", line="(.)", metadata={}),
        AnchorSegment(timestamp=4),
    ])


def test_compile_csv_preserves_content_rows_notes_and_quoted_text(timed_transcript: Transcript) -> None:
    rows = list(csv.DictReader(StringIO(compile_csv(timed_transcript))))
    assert rows == [
        {"speaker": "Ana", "line": "hi <there> & all\n\nagain", "start": "00:00:01.250", "end": "00:00:02.000",
         "note:gesture": "wave, then point", "note:event": ""},
        {"speaker": "B", "line": "yes", "start": "00:00:01.250", "end": "00:00:02.000",
         "note:gesture": "", "note:event": '{"visible": true}'},
        {"speaker": "", "line": " ", "start": "00:00:02.000", "end": "00:00:03.000",
         "note:gesture": "cut", "note:event": ""},
        {"speaker": "", "line": "(.)", "start": "00:00:03.000", "end": "00:00:04.000",
         "note:gesture": "", "note:event": ""},
    ]


def test_compile_csv_leaves_missing_boundaries_blank_and_keeps_distinct_note_columns() -> None:
    transcript = Transcript(speakers={}, segments=[
        ContentSegment(speaker_id="", line="**before**", text_format="markdown", metadata={"start": None}),
        AnchorSegment(timestamp=0),
        AnchorSegment(timestamp=3),
        ContentSegment(speaker_id="", line="**after**", metadata={"note:start": "café"}),
    ])
    assert list(csv.reader(StringIO(compile_csv(transcript)))) == [
        ["speaker", "line", "start", "end", "note:start", "note:note:start"],
        ["", "before", "", "00:00:00.000", "null", ""],
        ["", "**after**", "00:00:03.000", "", "", "café"],
    ]
    assert list(csv.reader(StringIO(compile_csv(Transcript(speakers={}, segments=[]))))) == [
        ["speaker", "line", "start", "end"],
    ]


def test_compile_latex_keeps_supported_formatting_and_escapes_literal_cells() -> None:
    transcript = Transcript(speakers={"A": Speaker(speaker_id="A", name="A & B", avg_relative_word_duration=1)}, segments=[
        AnchorSegment(timestamp=1.25),
        ContentSegment(speaker_id="A", line="**bold** *italic* <u>under</u> [↑] <b>tag</b>\nnext",
                       text_format="markdown", metadata={"event_name": {"observed": "50%"}}),
        ContentSegment(speaker_id="", line=r"*plain* <u>tag</u> \input{x}", metadata={"event_name": "#1"}),
        AnchorSegment(timestamp=2),
    ])
    latex = compile_latex(transcript)
    assert r"speaker & line & start & end & note:event\_name" in latex
    assert r"{A \& B} & \shortstack[l]{{\textbf{bold} \emph{italic} \underline{under} [↑] " in latex
    assert r"\textless{}b\textgreater{}tag\textless{}/b\textgreater{}}\\{next}} & 00:00:01.250 & 00:00:02.000" in latex
    assert r'\{"observed": "50\%"\}' in latex
    assert r"*plain* \textless{}u\textgreater{}tag\textless{}/u\textgreater{} \textbackslash{}input\{x\}" in latex
    assert r"\#1" in latex


def test_compile_srt_groups_lines_and_omits_empty_intervals(timed_transcript: Transcript) -> None:
    assert compile_srt(timed_transcript) == (
        "1\n00:00:01,250 --> 00:00:02,000\n[Ana] hi &lt;there&gt; &amp; all\nagain\n[B] yes\n\n"
        "2\n00:00:03,000 --> 00:00:04,000\n(.)\n\n"
    )


def test_compile_srt_can_omit_labels(timed_transcript: Transcript) -> None:
    assert compile_srt(timed_transcript, include_speaker_labels=False) == (
        "1\n00:00:01,250 --> 00:00:02,000\nhi &lt;there&gt; &amp; all\nagain\nyes\n\n"
        "2\n00:00:03,000 --> 00:00:04,000\n(.)\n\n"
    )


@pytest.mark.parametrize("labels", [True, False])
def test_compile_ttml_keeps_metadata_and_attributes_each_speaker_in_a_mixed_cue(timed_transcript: Transcript, labels: bool) -> None:
    root = ET.fromstring(compile_ttml(timed_transcript, include_speaker_labels=labels))
    namespace = {"tt": "http://www.w3.org/ns/ttml", "ttm": "http://www.w3.org/ns/ttml#metadata"}
    xml_id = "{http://www.w3.org/XML/1998/namespace}id"
    reference = f"{{{namespace['ttm']}}}agent"
    assert root.tag == f"{{{namespace['tt']}}}tt"
    agents = root.findall("tt:head/tt:metadata/ttm:agent", namespace)
    assert [(agent.get(xml_id), agent.get("type"), agent.findtext("ttm:name", namespaces=namespace)) for agent in agents] == [
        ("A", "person", "Ana"), ("B", "person", "B"),
    ]
    first, second = root.findall("tt:body/tt:div/tt:p", namespace)
    assert (first.get("begin"), first.get("end"), first.get(reference)) == ("00:00:01.250", "00:00:02.000", None)
    ana, other = first.findall("tt:span", namespace)
    assert (ana.get(reference), other.get(reference)) == ("A", "B")
    assert ana.text == ("[Ana] " if labels else "") + "hi <there> & all"
    line_break = ana.find("tt:br", namespace)
    assert line_break is not None and line_break.tail == "again"
    assert other.text == ("[B] yes" if labels else "yes")
    assert (second.get("begin"), second.get("end"), second.text) == ("00:00:03.000", "00:00:04.000", "(.)")
    assert second.get(reference) is None


def test_compile_ttml_links_single_speaker_cue_and_makes_invalid_ids_unique() -> None:
    transcript = Transcript(speakers={
        "1 Host": Speaker(speaker_id="1 Host", name="Host & guest", avg_relative_word_duration=1),
        "speaker_1_Host": Speaker(speaker_id="speaker_1_Host", name="Other", avg_relative_word_duration=1),
    }, segments=[
        AnchorSegment(timestamp=1), ContentSegment(speaker_id="1 Host", line="Welcome.", metadata={}), AnchorSegment(timestamp=2),
    ])
    ns = {"tt": "http://www.w3.org/ns/ttml", "ttm": "http://www.w3.org/ns/ttml#metadata"}
    root = ET.fromstring(compile_ttml(transcript, include_speaker_labels=False))
    agents = root.findall(".//ttm:agent", ns)
    ids = [agent.get("{http://www.w3.org/XML/1998/namespace}id") for agent in agents]
    assert ids == ["speaker_1_Host_", "speaker_1_Host"]
    assert agents[0].findtext("ttm:name", namespaces=ns) == "Host & guest"
    cue = root.find(".//tt:p", ns)
    assert cue is not None
    assert cue.get(f"{{{ns['ttm']}}}agent") == ids[0]
    assert cue.text == "Welcome."


@pytest.mark.parametrize("compiler", [compile_srt, compile_ttml])
@pytest.mark.parametrize(("start", "end", "message"), [
    (None, 2, "before the text"), (1, None, "closing timestamp anchor"),
    (2, 1, "after the preceding anchor"), (1, 1, "after the preceding anchor"),
    (1, 1.0001, "millisecond precision"), (-1, 1, "finite, nonnegative"),
])
def test_timed_exports_reject_unusable_anchor_intervals(compiler, start, end, message) -> None:
    segments: list[Segment] = [ContentSegment(speaker_id="", line="hello", metadata={})]
    if start is not None:
        segments.insert(0, AnchorSegment(timestamp=start))
    if end is not None:
        segments.append(AnchorSegment(timestamp=end))
    with pytest.raises(ValueError, match=message):
        compiler(Transcript(speakers={}, segments=segments))

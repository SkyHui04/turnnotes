import re
from collections import Counter

from markdown_it import MarkdownIt

# Parse inline emphasis only. HTML-like tokens are text unless they are a
# matched, exact underline delimiter. Never use the parser's HTML renderer.
_parser = MarkdownIt("zero", {"html": True}).enable(["emphasis", "escape", "html_inline"])
_markers = {"em_open": "*", "em_close": "*", "strong_open": "**", "strong_close": "**"}
_latex_styles = {"<u>": r"\underline", "**": r"\textbf", "*": r"\emph"}
_latex_escapes = str.maketrans({
    **{char: "\\" + char for char in "#$%&_{}"},
    "\\": r"\textbackslash{}", "^": r"\textasciicircum{}", "~": r"\textasciitilde{}",
    "<": r"\textless{}", ">": r"\textgreater{}", "|": r"\textbar{}",
})


def _inline_tokens(source: str) -> list[tuple[str, str]]:
    tokens = _parser.parseInline(source)[0].children or []
    open_underlines: list[int] = []
    matched_underlines: set[int] = set()
    for index, token in enumerate(tokens):
        if token.type == "html_inline" and token.content == "<u>":
            open_underlines.append(index)
        elif token.type == "html_inline" and token.content == "</u>" and open_underlines:
            matched_underlines.update((open_underlines.pop(), index))

    return [
        ("open" if token.nesting == 1 else "close", _markers[token.type]) if token.type in _markers
        else ("open" if token.content == "<u>" else "close", token.content) if index in matched_underlines
        else ("text", "\n" if token.type in ("softbreak", "hardbreak") else token.content)
        for index, token in enumerate(tokens)
    ]


def markdown_to_text(source: str) -> str:
    return "".join(text for kind, text in _inline_tokens(source) if kind == "text")


def escape_markdown(text: str) -> str:
    text = re.sub(r"([\\`*_\[\]<>~#|&+-])", r"\\\1", text)
    text = re.sub(r"(?m)^(\s*\d+)([.)])(?=\s)", r"\1\\\2", text)
    return text.replace("\r\n", "\n").replace("\r", "\n").replace("\n", "<br>\n")


def export_markdown(source: str) -> str:
    return "".join(escape_markdown(text) if kind == "text" else text for kind, text in _inline_tokens(source))


def latex_cell(source: str, *, markdown: bool = False) -> str:
    source = source.replace("\r\n", "\n").replace("\r", "\n")
    tokens = _inline_tokens(source) if markdown else [("text", source)]
    active_styles: Counter[str] = Counter()
    lines = [""]
    for kind, text in tokens:
        if kind != "text":
            marker = "<u>" if text == "</u>" else text
            active_styles[marker] += 1 if kind == "open" else -1
            continue

        # Close formatting within each visual line so a line break stays inside the cell.
        for index, part in enumerate(text.split("\n")):
            if index:
                lines.append("")
            if part:
                formatted = part.translate(_latex_escapes)
                for marker, command in reversed(_latex_styles.items()):
                    if active_styles[marker]:
                        formatted = f"{command}{{{formatted}}}"
                lines[-1] += formatted

    if len(lines) == 1:
        return lines[0]
    stacked = r"\\".join("{" + line + "}" if line else r"\strut" for line in lines)
    return rf"\shortstack[l]{{{stacked}}}"

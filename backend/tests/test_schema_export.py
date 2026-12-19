import json
import re
import runpy
from pathlib import Path
from types import ModuleType

import pytest

from scripts import export_schema


def test_schema_discovery_includes_nested_local_classes_only(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    root = tmp_path / "app" / "schema"
    nested = root / "nested"
    nested.mkdir(parents=True)
    for path in (root / "__init__.py", root / "models.py", nested / "extra.py"):
        path.touch()

    modules = {name: ModuleType(name) for name in ("app.schema", "app.schema.models", "app.schema.nested.extra")}
    local = type("Local", (), {"__module__": "app.schema.models"})
    nested_class = type("Nested", (), {"__module__": "app.schema.nested.extra"})
    modules["app.schema.models"].__dict__.update(Local=local, Imported=nested_class)
    modules["app.schema.nested.extra"].__dict__["Nested"] = nested_class

    monkeypatch.setattr(export_schema, "__file__", str(tmp_path / "scripts" / "export_schema.py"))
    monkeypatch.setattr(export_schema, "import_module", modules.__getitem__)
    assert list(export_schema.iter_schema_classes()) == [local, nested_class]


def test_schema_export_outputs_models_with_resolvable_references(capsys: pytest.CaptureFixture) -> None:
    runpy.run_path(export_schema.__file__, run_name="__main__")
    output = capsys.readouterr().out
    definitions = json.loads(output)["$defs"]
    assert {"DraftRequest", "JtsConfig", "Transcript", "Segment", "WhisperSegment", "WhisperWordSegment"} <= definitions.keys()
    references = set(re.findall(r'"\$ref": "#/\$defs/([^\"]+)"', output))
    assert references and references <= definitions.keys()
    assert "words" not in definitions["WhisperSegment"]["required"]

import json
from collections.abc import Iterator
from importlib import import_module
from inspect import getmembers, isclass
from pathlib import Path

from pydantic import TypeAdapter
from pydantic.json_schema import GenerateJsonSchema


class SharedModelJsonSchema(GenerateJsonSchema):
    def field_title_should_be_set(self, schema) -> bool:
        # Field titles would become separate TypeScript aliases for primitive types.
        return False


def iter_schema_classes() -> Iterator[type]:
    schema_dir = Path(__file__).resolve().parents[1] / "app" / "schema"

    for path in sorted(schema_dir.rglob("*.py")):
        parts = path.relative_to(schema_dir).with_suffix("").parts
        if parts[-1] == "__init__":
            parts = parts[:-1]
        module = import_module(".".join(("app", "schema", *parts)))

        for _, cls in getmembers(module, isclass):
            if cls.__module__ == module.__name__:
                yield cls


if __name__ == "__main__":
    _, schema = TypeAdapter.json_schemas(
        [(cls, "validation", TypeAdapter(cls)) for cls in iter_schema_classes()],
        schema_generator=SharedModelJsonSchema,
    )
    print(json.dumps(schema))

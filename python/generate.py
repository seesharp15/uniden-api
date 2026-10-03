#!/usr/bin/env python3
"""Generate uniden_api/_routes.py from ../docs/openapi.json.

    python3 generate.py           write uniden_api/_routes.py
    python3 generate.py --check   exit 1 if the committed file differs from the document

The OpenAPI document is written by `npx tsx scripts/openapi.mjs` from the service's route
table. It gives each body field a meaning but no type and no required flag, so the types here
are inferred: first from the description ("boolean", "integer", "seconds", ...), then from the
field name. Every body and query argument is optional and omitted when None; the service
answers 422 when a field it needs is missing. A field that neither rule covers is typed Any
and reported on stderr.
"""
from __future__ import annotations

import json
import keyword
import re
import sys
from pathlib import Path
from typing import Any

HERE = Path(__file__).resolve().parent
DOCUMENT = HERE.parent / "docs" / "openapi.json"
OUTPUT = HERE / "uniden_api" / "_routes.py"

# Description rules, tried in order. Each pattern is matched against the field's description.
DESCRIPTION_TYPES: list[tuple[str, str]] = [
    (r"^boolean\b", "bool"),
    (r"^integer\b", "int"),
    (r"^seconds\b", "float"),
    (r"^number or string\b", "float | str"),
    (r"^\d+ booleans\b", "list[bool]"),
    (r"^\d+ values of\b", "list[int]"),
    (r"^\d+-\d+$", "int"),
]

# Name rules, for fields whose description does not say.
NAME_TYPES: dict[str, str] = {
    "allow_denied": "bool",
    "allow_removed": "bool",
    "command": "str",
    "count": "int",
    "database_counter": "int",
    "daylight_saving": "str | int",
    "direction": "str",
    "exit_menu": "bool",
    "expect": "str | list[str]",
    "favorites": "int",
    "fft_type": "str | int",
    "index": "str | int",
    "key": "str",
    "kind": "str",
    "latitude": "float | str",
    "local_datetime": "str",
    "longitude": "float | str",
    "menu": "str",
    "mode": "str",
    "on_off": "str",
    "on_timeout": "str",
    "parameters": "list[str | int]",
    "parent": "str | int",
    "payload_bytes": "int",
    "range": "float | str",
    "reserved": "str",
    "response": "bool",
    "status": "int",
    "system": "int",
    "value": "str | int",
}

# Path segments are always sent as text; numbers are accepted for convenience.
PATH_TYPE = "str | int"


def field_type(name: str, description: str, unknown: list[str], where: str) -> str:
    for pattern, typ in DESCRIPTION_TYPES:
        if re.search(pattern, description):
            return typ
    if name in NAME_TYPES:
        return NAME_TYPES[name]
    unknown.append(f"{where}: {name} ({description!r})")
    return "Any"


def identifier(name: str) -> str:
    ident = re.sub(r"\W", "_", name)
    if ident[:1].isdigit():
        ident = "_" + ident
    return ident + "_" if keyword.iskeyword(ident) else ident


def doc_text(text: str) -> str:
    return text.replace("\\", "\\\\").replace('"""', '\\"\\"\\"')


def wrap(text: str, width: int, indent: str) -> list[str]:
    words, lines, line = text.split(), [], ""
    for word in words:
        if line and len(line) + 1 + len(word) > width:
            lines.append(indent + line)
            line = word
        else:
            line = f"{line} {word}" if line else word
    if line:
        lines.append(indent + line)
    return lines


def operations(document: dict[str, Any]) -> list[dict[str, Any]]:
    ops = []
    for path, methods in document["paths"].items():
        for method, op in methods.items():
            ops.append({"path": path, "method": method.upper(), **op})
    return ops


def render_method(op: dict[str, Any], unknown: list[str]) -> list[str]:
    op_id = op["operationId"]
    name = identifier(op_id)
    params = op.get("parameters", [])
    path_params = [p for p in params if p["in"] == "path"]
    query_params = [p for p in params if p["in"] == "query"]
    body_schema = op.get("requestBody", {}).get("content", {}).get("application/json", {}).get("schema", {})
    body_fields = body_schema.get("properties", {})

    signature = ["self"]
    args_doc: list[tuple[str, str, str]] = []
    seen: set[str] = set()

    def claim(wire: str) -> str:
        py = identifier(wire)
        if py in seen:
            raise SystemExit(f"generate: {op_id} has two arguments named {py}")
        seen.add(py)
        return py

    path_expr = op["path"]
    for p in path_params:
        py = claim(p["name"])
        signature.append(f"{py}: {PATH_TYPE}")
        args_doc.append((py, "path", p.get("description", "")))
        path_expr = path_expr.replace("{" + p["name"] + "}", "{_segment(" + py + ")}")
    keyword_args: list[str] = []
    query_items: list[str] = []
    for p in query_params:
        py = claim(p["name"])
        typ = field_type(p["name"], p.get("description", ""), unknown, f"{op_id} query")
        keyword_args.append(f"{py}: {typ} | None = None")
        query_items.append(f"{json.dumps(p['name'])}: {py}")
        args_doc.append((py, "query", p.get("description", "")))
    body_items: list[str] = []
    for wire, schema in body_fields.items():
        py = claim(wire)
        typ = field_type(wire, schema.get("description", ""), unknown, f"{op_id} body")
        keyword_args.append(f"{py}: {typ} | None = None")
        body_items.append(f"{json.dumps(wire)}: {py}")
        args_doc.append((py, "body", schema.get("description", "")))
    if keyword_args:
        signature.append("*")
        signature.extend(keyword_args)

    path_literal = f'f"{path_expr}"' if path_params else json.dumps(op["path"])
    call = [json.dumps(op["method"]), path_literal]
    if "requestBody" in op:
        call.append("body=_fields({" + ", ".join(body_items) + "})")
    if query_items:
        call.append("query=_fields({" + ", ".join(query_items) + "})")

    tags = ", ".join(op.get("tags", []))
    lines = [f"    def {name}({', '.join(signature)}) -> Any:"]
    doc = ['        """' + doc_text(op.get("summary", "").strip() or op_id)]
    doc.append("")
    doc.append(f"        {op['method']} {doc_text(op['path'])} ({doc_text(tags)}). Effect: {doc_text(op.get('x-effect', 'unknown'))}.")
    if args_doc:
        doc.append("")
        doc.append("        Args:")
        for py, where, description in args_doc:
            text = f"{py}: ({where}) {description}".rstrip()
            doc.extend(wrap(doc_text(text), 84, "            "))
    doc.append('        """')
    lines.extend(doc)
    lines.append(f"        return self.request({', '.join(call)})")
    return lines


def render(document: dict[str, Any]) -> tuple[str, list[str]]:
    unknown: list[str] = []
    ops = operations(document)
    names = [identifier(op["operationId"]) for op in ops]
    duplicates = sorted({n for n in names if names.count(n) > 1})
    if duplicates:
        raise SystemExit(f"generate: operationIds collide as Python names: {', '.join(duplicates)}")
    info = document.get("info", {})
    out = [
        "# Generated by python/generate.py from docs/openapi.json. Do not edit by hand.",
        f"# Service: {info.get('title', '')} {info.get('version', '')}; OpenAPI {document.get('openapi', '')}.",
        "# To change it, edit the route table (src/core/http/api.ts), run",
        "# `npx tsx scripts/openapi.mjs`, then `python3 python/generate.py`.",
        '"""One method per operation in the service\'s OpenAPI document."""',
        "",
        "from __future__ import annotations",
        "",
        "from typing import Any",
        "from urllib.parse import quote",
        "",
        "#: (operationId, method, path, effect) for every operation, in document order.",
        "ROUTES: tuple[tuple[str, str, str, str], ...] = (",
    ]
    for op in ops:
        out.append(f"    ({json.dumps(op['operationId'])}, {json.dumps(op['method'])}, {json.dumps(op['path'])}, {json.dumps(op.get('x-effect', 'unknown'))}),")
    out += [
        ")",
        "",
        "",
        "def _segment(value: str | int) -> str:",
        '    return quote(str(value), safe="")',
        "",
        "",
        "def _fields(fields: dict[str, Any]) -> dict[str, Any]:",
        "    return {k: v for k, v in fields.items() if v is not None}",
        "",
        "",
        "class Routes:",
        '    """The generated operations. `Client` supplies `request`."""',
        "",
        "    def request(self, method: str, path: str, body: Any = None, query: dict[str, Any] | None = None) -> Any:",
        "        raise NotImplementedError",
    ]
    for op in ops:
        out.append("")
        out.extend(render_method(op, unknown))
    return "\n".join(out) + "\n", unknown


def main(argv: list[str]) -> int:
    check = "--check" in argv
    if not DOCUMENT.exists():
        print(f"generate: {DOCUMENT} is missing; run `npx tsx scripts/openapi.mjs` first", file=sys.stderr)
        return 1
    text, unknown = render(json.loads(DOCUMENT.read_text(encoding="utf-8")))
    for line in unknown:
        print(f"generate: no type rule for {line}; typed Any", file=sys.stderr)
    count = text.count("\n    def ") - 1
    if check:
        current = OUTPUT.read_text(encoding="utf-8") if OUTPUT.exists() else ""
        if current != text:
            print("generate: uniden_api/_routes.py is stale; run `python3 python/generate.py`", file=sys.stderr)
            return 1
        print(f"generate: uniden_api/_routes.py is current ({count} methods)")
        return 0
    OUTPUT.write_text(text, encoding="utf-8")
    print(f"generate: wrote uniden_api/_routes.py ({count} methods)")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

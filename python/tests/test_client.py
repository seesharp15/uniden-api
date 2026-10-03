"""The client against a stub service on a loopback port: no radio, no outside network."""
from __future__ import annotations

import inspect
import json
import socketserver
import threading
import time
from collections.abc import Iterator
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.error import URLError
from urllib.parse import parse_qs, urlsplit

import pytest

import generate
from uniden_api import ROUTES, APIError, Client

DOCUMENT = Path(__file__).resolve().parents[2] / "docs" / "openapi.json"

WIRE_OK = {"command": "VOL", "fields": ["OK"], "xml": None, "binary_base64": None, "raw_base64": "Vk9MLE9LDQ==", "is_error": False}
SCANNER_EVENT = {"response": {"command": "GSI", "fields": [], "xml": None, "binary_base64": None, "raw_base64": "", "is_error": False}, "dropped": 0}


class Stub(BaseHTTPRequestHandler):
    """Answers a handful of routes the way the Node service does."""

    protocol_version = "HTTP/1.1"
    seen: list[dict[str, Any]]
    api_key: str | None = None

    def log_message(self, *args: Any) -> None:
        pass

    def reply(self, status: int, body: Any, content_type: str = "application/json; charset=utf-8") -> None:
        data = body.encode() if isinstance(body, str) else json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def chunk(self, text: str) -> None:
        data = text.encode()
        self.wfile.write(f"{len(data):x}\r\n".encode() + data + b"\r\n")
        self.wfile.flush()

    def handle_any(self) -> None:
        url = urlsplit(self.path)
        length = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(length) if length else b""
        body = json.loads(raw) if raw else None
        self.seen.append({"method": self.command, "path": self.path, "query": parse_qs(url.query), "body": body, "headers": dict(self.headers)})
        if self.api_key and self.headers.get("Authorization") != f"Bearer {self.api_key}":
            return self.reply(401, {"error": "Unauthorized", "message": "A valid bearer token is required."})
        route = (self.command, url.path)
        if route == ("GET", "/health"):
            return self.reply(200, {"connected": True, "transport": "test", "port": "memory", "model": "SDS100", "demo": False})
        if route == ("GET", "/v1/identity"):
            return self.reply(200, {"model": "SDS100", "firmware": "Version 1.23.15"})
        if route == ("GET", "/v1/status"):
            return self.reply(200, {"mode": "Scan Mode", "database_counter": 3, "scanner_state": {"scanning": True}})
        if route == ("PUT", "/v1/volume"):
            if not isinstance(body, dict) or not 0 <= body.get("level", -1) <= 29:
                return self.reply(422, {"error": "ArgumentError", "message": "VOL level must be 0-29", "command": "VOL"})
            return self.reply(200, WIRE_OK)
        if route == ("GET", "/v1/display"):
            return self.reply(200, {"form": "GST" if parse_qs(url.query).get("waterfall") == ["true"] else "STS", "lines": []})
        if route == ("GET", "/v1/analysis/sessions"):
            return self.reply(200, [])
        if self.command == "GET" and url.path.startswith("/v1/lists/"):
            return self.reply(200, [{"tag": "node", "attributes": {}, "children": []}])
        if self.command == "PUT" and url.path.startswith("/v1/monitor-lists/"):
            return self.reply(202, {"id": "abc", "index": url.path.rsplit("/", 1)[1], "status": "running", "wanted": (body or {})["enabled"]})
        if route == ("POST", "/v1/scan/resume"):
            time.sleep(0.4)
            return self.reply(200, {"changed": False, "confirmed": True, "steps": []})
        if route == ("POST", "/v1/command"):
            return self.reply(504, {"error": "CommandTimeout", "message": "AST timed out", "outcome": "unknown", "connection_closed": False})
        if route == ("POST", "/v1/power-off"):
            return self.reply(502, "Bad Gateway", "text/plain")
        if route == ("GET", "/v1/events"):
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream")
            self.send_header("Transfer-Encoding", "chunked")
            self.end_headers()
            self.chunk(": connected\n\n")
            self.chunk(f"event: scanner\ndata: {json.dumps(SCANNER_EVENT)}\n\n")
            self.chunk(": heartbeat\n\n")
            # One event split across two chunks, with CRLF line ends and two data lines.
            self.chunk("event: scanner\r\ndata: {\"response\":\r\n")
            self.chunk("data:  {\"command\": \"PSI\"}, \"dropped\": 2}\r\n\r\n")
            self.chunk("data: not json\n\n")
            self.chunk("")
            return None
        return self.reply(404, {"error": "NotFound", "message": f"No route for {self.command} {url.path}"})

    do_GET = do_PUT = do_POST = do_DELETE = handle_any


class LoopbackServer(ThreadingHTTPServer):
    daemon_threads = True

    def server_bind(self) -> None:
        # HTTPServer.server_bind looks up the host's FQDN, which can take half a minute on macOS.
        socketserver.TCPServer.server_bind(self)
        self.server_name, self.server_port = "127.0.0.1", self.server_address[1]


@pytest.fixture
def stub() -> Iterator[tuple[str, type[Stub]]]:
    handler = type("Handler", (Stub,), {"seen": [], "api_key": None})
    server = LoopbackServer(("127.0.0.1", 0), handler)
    thread = threading.Thread(target=server.serve_forever, kwargs={"poll_interval": 0.02}, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{server.server_address[1]}", handler
    finally:
        server.shutdown()
        server.server_close()


def test_convenience_methods_read_health_identity_and_status(stub: tuple[str, type[Stub]]) -> None:
    base, handler = stub
    client = Client(base + "/")
    assert client.health()["connected"] is True
    assert client.identity() == {"model": "SDS100", "firmware": "Version 1.23.15"}
    assert client.status()["scanner_state"] == {"scanning": True}
    assert [s["path"] for s in handler.seen] == ["/health", "/v1/identity", "/v1/status"]
    assert all("Authorization" not in s["headers"] for s in handler.seen)


def test_generated_methods_send_the_documented_method_path_body_and_query(stub: tuple[str, type[Stub]]) -> None:
    base, handler = stub
    client = Client(base)
    assert client.put_v1_volume(level=6) == WIRE_OK
    assert client.get_v1_display(waterfall=True)["form"] == "GST"
    assert client.get_v1_lists_kind("a b/c", parent=3) == [{"tag": "node", "attributes": {}, "children": []}]
    assert client.get_v1_analysis_sessions() == []
    put, display, lists, _ = handler.seen
    assert (put["method"], put["path"], put["body"]) == ("PUT", "/v1/volume", {"level": 6})
    assert put["headers"]["Content-Type"] == "application/json"
    assert display["path"] == "/v1/display?waterfall=true"
    assert lists["path"] == "/v1/lists/a%20b%2Fc?parent=3"
    assert lists["body"] is None


def test_none_arguments_are_left_out_of_the_body(stub: tuple[str, type[Stub]]) -> None:
    base, handler = stub
    job = Client(base).put_v1_monitor_lists_index(1, enabled=True)
    assert job == {"id": "abc", "index": "1", "status": "running", "wanted": True}
    assert handler.seen[0]["body"] == {"enabled": True}


def test_a_refusal_raises_api_error_with_the_json_body(stub: tuple[str, type[Stub]]) -> None:
    base, _ = stub
    client = Client(base)
    with pytest.raises(APIError) as refused:
        client.put_v1_volume(level=99)
    assert refused.value.status == 422
    assert refused.value.error == "ArgumentError"
    assert refused.value.body == {"error": "ArgumentError", "message": "VOL level must be 0-29", "command": "VOL"}
    assert str(refused.value) == "422 ArgumentError: VOL level must be 0-29"
    with pytest.raises(APIError) as timed_out:
        client.post_v1_command(command="AST", parameters=["CURRENT_ACTIVITY", 1], timeout=0.05)
    assert timed_out.value.status == 504
    assert timed_out.value.body["outcome"] == "unknown"
    with pytest.raises(APIError) as missing:
        client.request("GET", "/nope")
    assert (missing.value.status, missing.value.error) == (404, "NotFound")


def test_a_reply_that_is_not_json_still_raises_api_error(stub: tuple[str, type[Stub]]) -> None:
    base, _ = stub
    with pytest.raises(APIError) as bad:
        Client(base).post_v1_power_off()
    assert (bad.value.status, bad.value.body, bad.value.error, bad.value.message) == (502, "Bad Gateway", None, "Bad Gateway")


def test_the_api_key_is_sent_as_a_bearer_token(stub: tuple[str, type[Stub]]) -> None:
    base, handler = stub
    handler.api_key = "secret"
    with pytest.raises(APIError) as denied:
        Client(base).health()
    assert (denied.value.status, denied.value.error) == (401, "Unauthorized")
    assert Client(base, api_key="secret").health()["connected"] is True
    assert handler.seen[-1]["headers"]["Authorization"] == "Bearer secret"


def test_a_body_timeout_extends_the_http_timeout(stub: tuple[str, type[Stub]]) -> None:
    base, _ = stub
    client = Client(base, timeout=0.1)
    with pytest.raises((TimeoutError, URLError)):
        client.post_v1_scan_resume()
    assert client.post_v1_scan_resume(timeout=1)["confirmed"] is True


def test_events_yields_each_server_sent_event_and_skips_comments(stub: tuple[str, type[Stub]]) -> None:
    base, handler = stub
    events = list(Client(base).events(commands=["GSI", "PSI"]))
    assert events == [
        {"event": "scanner", "data": SCANNER_EVENT},
        {"event": "scanner", "data": {"response": {"command": "PSI"}, "dropped": 2}},
        {"event": "message", "data": "not json"},
    ]
    assert handler.seen[0]["path"] == "/v1/events?commands=GSI%2CPSI"
    assert handler.seen[0]["headers"]["Accept"] == "text/event-stream"


def test_closing_the_event_generator_early_closes_the_stream(stub: tuple[str, type[Stub]]) -> None:
    base, _ = stub
    opened: list[Any] = []

    class Watched(Client):
        def _open(self, request: Any, timeout: float) -> Any:
            opened.append(super()._open(request, timeout))
            return opened[-1]

    stream = Watched(base).events("GSI")
    assert next(stream)["event"] == "scanner"
    assert not opened[0].closed
    stream.close()
    assert opened[0].closed


def test_every_route_has_a_method_that_names_its_effect() -> None:
    assert len(ROUTES) == len({r[0] for r in ROUTES})
    for operation_id, method, path, effect in ROUTES:
        func = getattr(Client, generate.identifier(operation_id))
        assert f"{method} {path} " in (func.__doc__ or "")
        assert f"Effect: {effect}." in (func.__doc__ or "")
        assert inspect.signature(func).return_annotation == "Any"


@pytest.mark.skipif(not DOCUMENT.exists(), reason="docs/openapi.json is not in this checkout")
def test_the_generated_module_matches_the_openapi_document() -> None:
    text, unknown = generate.render(json.loads(DOCUMENT.read_text(encoding="utf-8")))
    assert unknown == []
    assert generate.OUTPUT.read_text(encoding="utf-8") == text

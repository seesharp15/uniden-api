"""A thin client for the uniden-api HTTP service, on the standard library alone."""
from __future__ import annotations

import json
from collections.abc import Generator, Iterable, Iterator
from typing import Any, cast
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, build_opener

from ._routes import Routes

__all__ = ["APIError", "Client"]

VERSION = "0.0.0"

# A body field named `timeout` asks the service to wait that many seconds for the radio, so the
# HTTP read must wait at least that long plus this margin.
TIMEOUT_MARGIN = 5.0


class APIError(Exception):
    """The service answered 4xx or 5xx.

    `status` is the HTTP status. `body` is the decoded JSON reply, normally
    `{"error": ..., "message": ..., ...}`, or the reply text when it was not JSON.
    """

    def __init__(self, status: int, body: Any) -> None:
        self.status = status
        self.body = body
        super().__init__(f"{status} {self.error or 'HTTPError'}: {self.message or ''}".rstrip(": "))

    @property
    def error(self) -> str | None:
        """The error name the service gave, such as `ArgumentError` or `CommandTimeout`."""
        return self.body.get("error") if isinstance(self.body, dict) else None

    @property
    def message(self) -> str | None:
        """The service's explanation, or the reply text when the body was not JSON."""
        if isinstance(self.body, dict):
            return self.body.get("message")
        return self.body if isinstance(self.body, str) and self.body else None


def _query_value(value: Any) -> str:
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, (list, tuple)):
        return ",".join(_query_value(v) for v in value)
    return str(value)


def _decode(raw: bytes) -> Any:
    text = raw.decode("utf-8", errors="replace").strip()
    if not text:
        return None
    try:
        return json.loads(text)
    except ValueError:
        return text


class Client(Routes):
    """A client for one service.

    `base_url` is where the service listens (`uniden-api serve` defaults to
    http://127.0.0.1:8000). `api_key` is sent as a bearer token. `timeout` is the HTTP
    timeout in seconds; a request whose body carries `timeout` waits that long plus a
    margin. Network failures raise the standard library's `URLError` or `TimeoutError`.
    """

    def __init__(self, base_url: str = "http://127.0.0.1:8000", api_key: str | None = None, timeout: float = 10) -> None:
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key
        self.timeout = timeout
        self._opener = build_opener()

    def _url(self, path: str, query: dict[str, Any] | None) -> str:
        url = self.base_url + (path if path.startswith("/") else "/" + path)
        pairs = [(k, _query_value(v)) for k, v in (query or {}).items() if v is not None]
        if pairs:
            url += ("&" if "?" in url else "?") + urlencode(pairs)
        return url

    def _headers(self, accept: str) -> dict[str, str]:
        headers = {"Accept": accept, "User-Agent": f"uniden-api-python/{VERSION}"}
        if self.api_key:
            headers["Authorization"] = f"Bearer {self.api_key}"
        return headers

    def _open(self, request: Request, timeout: float) -> Any:
        try:
            return self._opener.open(request, timeout=timeout)
        except HTTPError as e:
            with e:
                body = _decode(e.read())
            raise APIError(e.code, body) from None

    def request(self, method: str, path: str, body: Any = None, query: dict[str, Any] | None = None, *, timeout: float | None = None) -> dict[str, Any] | list[Any]:
        """Send one request and return the decoded JSON reply (a dict, or a list for listings).

        Raises APIError on 4xx and 5xx.
        """
        headers = self._headers("application/json")
        data = None
        if body is not None:
            data = json.dumps(body).encode("utf-8")
            headers["Content-Type"] = "application/json"
        wait = self.timeout if timeout is None else timeout
        if isinstance(body, dict) and isinstance(body.get("timeout"), (int, float)) and not isinstance(body["timeout"], bool):
            wait = max(wait, float(body["timeout"]) + TIMEOUT_MARGIN)
        request = Request(self._url(path, query), data=data, headers=headers, method=method.upper())
        with self._open(request, wait) as reply:
            result = _decode(reply.read())
        return cast("dict[str, Any] | list[Any]", {} if result is None else result)

    def events(self, commands: Iterable[str] | str | None = None, *, timeout: float | None = None) -> Generator[dict[str, Any], None, None]:
        """Stream GET /v1/events: the radio's unsolicited frames as server-sent events.

        Yields `{"event": name, "data": payload}` per event. The service names every event
        `scanner` and sends `{"response": <wire reply>, "dropped": <count>}` as its data.
        `commands` filters by reply name. Heartbeats are skipped. Closing the generator,
        or breaking out of the loop, closes the stream. `timeout` bounds the wait for each
        line; the service sends a heartbeat every second.
        """
        query = {"commands": [commands] if isinstance(commands, str) else list(commands)} if commands else None
        request = Request(self._url("/v1/events", query), headers=self._headers("text/event-stream"), method="GET")
        with self._open(request, self.timeout if timeout is None else timeout) as stream:
            yield from _parse_events(stream)

    def health(self) -> dict[str, Any]:
        """GET /health: whether the service has the radio, and how. Never touches the radio."""
        return cast("dict[str, Any]", self.request("GET", "/health"))

    def identity(self) -> dict[str, Any]:
        """GET /v1/identity: `{"model": ..., "firmware": ...}` from MDL and VER."""
        return cast("dict[str, Any]", self.request("GET", "/v1/identity"))

    def status(self) -> dict[str, Any]:
        """GET /v1/status: one GSI reading with the folded scan state."""
        return cast("dict[str, Any]", self.request("GET", "/v1/status"))


def _parse_events(stream: Any) -> Iterator[dict[str, Any]]:
    """Server-sent events per the WHATWG rules: fields until a blank line, comments skipped."""
    name, data = "", list[str]()
    while True:
        raw = stream.readline()
        if not raw:
            return
        line = raw.decode("utf-8", errors="replace").rstrip("\r\n")
        if not line:
            if data:
                text = "\n".join(data)
                try:
                    payload: Any = json.loads(text)
                except ValueError:
                    payload = text
                yield {"event": name or "message", "data": payload}
            name, data = "", list[str]()
            continue
        if line.startswith(":"):
            continue
        field, _, value = line.partition(":")
        value = value[1:] if value.startswith(" ") else value
        if field == "event":
            name = value
        elif field == "data":
            data.append(value)

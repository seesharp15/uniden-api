# uniden-api for Python

A thin, typed client for the uniden-api HTTP service (`uniden-api serve`). It has no dependencies beyond the Python standard library and needs Python 3.11 or later.

It replaces the earlier Python scanner package. The radio is now driven by the Node service, and this package only talks HTTP to it.

## Install

```sh
pip install "uniden-api @ git+https://github.com/seesharp15/uniden-api.git#subdirectory=python"
```

From a checkout, run `pip install ./python`.

## Example

```python
from uniden_api import APIError, Client

client = Client("http://127.0.0.1:8000", api_key=None)   # api_key when the service has one
print(client.identity())                                  # {'model': 'SDS100', 'firmware': '...'}
print(client.status()["scanner_state"])                   # the folded scan state
client.put_v1_volume(level=6)                             # one method per operation
try:
    client.put_v1_volume(level=99)
except APIError as e:
    print(e.status, e.error, e.message)                   # 422 ArgumentError ...
for event in client.events(commands=["PSI"]):             # GET /v1/events
    print(event["data"]["response"]["command"]); break
```

## The client

- **`Client(base_url, api_key=None, timeout=10)`** sends `api_key` as a bearer token. The service requires a token whenever it listens beyond loopback.
- **`request(method, path, body=None, query=None)`** sends one request and returns the decoded JSON reply. Listings come back as a list and everything else as a dict.
- **`health()`, `identity()` and `status()`** read `GET /health`, `GET /v1/identity` and `GET /v1/status`.
- **`events(commands=None)`** is a generator over `GET /v1/events`. It yields `{"event": "scanner", "data": {"response": <wire reply>, "dropped": <count>}}` for each unsolicited frame and skips heartbeats. Breaking out of the loop closes the stream. Nothing is replayed, so frames that arrive before you connect are not seen.
- **Generated methods** are named after the operationId, such as `put_v1_volume` or `get_v1_lists_kind`. Path parameters are positional. Body and query fields are keyword-only and left out when `None`.
- **Timeouts.** A body field named `timeout` asks the service to wait that long for the radio. The HTTP read then waits that long plus five seconds, whatever the client's own `timeout`.

`ROUTES` lists `(operationId, method, path, effect)` for every operation. The effect is the worst thing the route's radio commands can do: `read-only`, `reversible`, `setting`, `destructive` or `hazardous`. Each method's docstring repeats it. `post_v1_command` and `post_v1_power_off` are `hazardous`.

## Errors

Every 4xx and 5xx reply raises `APIError`. It carries `status`, `body` (the decoded JSON reply, or its text when it was not JSON), and the `error` and `message` fields from that body. Network failures raise the standard library's `URLError` or `TimeoutError` instead.

| Status | Meaning |
| --- | --- |
| 200 | Done. |
| 202 | A monitor-list toggle is running as a job. Poll `get_v1_monitor_lists_jobs_id` until its status leaves `running`. |
| 400 | The body was not JSON. |
| 401 | The bearer token is missing or wrong. |
| 404 | No such route, job or recorded analysis. |
| 405 | The path exists but not with that method. |
| 409 | The radio refused (`CommandRefused`, with the radio's `code`), a handle went stale, or a toggle is already in flight. |
| 413 | The body was larger than 1 MiB. |
| 422 | A bad or missing argument (`ArgumentError` or `ValidationError`). |
| 500 | An unexpected failure in the service. |
| 502 | The radio's reply could not be read. |
| 503 | The connection to the radio is down. The next request that needs it reopens it. |
| 504 | The radio did not answer in time. The outcome is unknown, so read the state back before retrying. |

The radio answers `OK` to some arguments it then ignores. A 200 means the radio accepted the command, not that the setting took. Read it back when it matters.

## Generated code

`uniden_api/_routes.py` is generated from `docs/openapi.json` by `generate.py` and committed. Do not edit it by hand. After a change to the route table in `src/core/http/api.ts`, regenerate both files from the repository root:

```sh
npx tsx scripts/openapi.mjs     # writes docs/openapi.json
python3 python/generate.py      # writes python/uniden_api/_routes.py
```

Both commands take `--check`, which fails when the committed file is stale.

The OpenAPI document describes each body field in words but gives it no type and no required flag. `generate.py` infers the Python types from those words and the field names, and prints any field it cannot type. Every body and query argument is therefore optional, and the service answers 422 when a needed one is missing.

## Tests

```sh
cd python
python3 -m venv .venv && .venv/bin/pip install pytest
.venv/bin/python -m pytest -q
```

The tests run the client against a stub server on a loopback port. They need no radio and no network.

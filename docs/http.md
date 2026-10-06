# HTTP service and clients

`uniden-api/node` serves the library over HTTP so that a browser page, a script in another language, or a relay can use one radio through one owner of the port.

```sh
npx uniden-api serve --port /dev/cu.usbmodem11101 --http-port 8000 --api-key secret
curl -H "X-API-Key: secret" http://127.0.0.1:8000/v1/status
```

## The routes

Every route is a method on `Scanner` or a routine, so the service adds no behavior of its own. The route table (`createApi` in the core entry point) is the same object the server, the tests and the OpenAPI generator read.

| Area | Routes |
|---|---|
| Health | `GET /v1/health`, `POST /v1/reconnect`, `POST /v1/keep-alive` |
| Identity and state | `GET /v1/identity`, `/v1/status`, `/v1/scanner-state`, `/v1/display`, `/v1/charge`; `PUT /v1/push` |
| Levels and keys | `GET`/`PUT /v1/volume`, `/v1/squelch`; `POST /v1/keys` |
| Scanning | `/v1/tune`, `/v1/scan`, `/v1/scan/resume`, `/v1/mode`, `/v1/hold`, `/v1/holds/:kind`, `/v1/move`, `/v1/avoid`, `/v1/tags`, `/v1/power-off` |
| Lists | `GET /v1/lists/:kind`, `/v1/monitor-lists` and its jobs, `/v1/quick-keys`, `/v1/services` |
| Menus | `POST /v1/menu/open`, `GET /v1/menu`, `POST /v1/menu/read`, `PUT /v1/menu/value`, `POST /v1/menu/back` |
| Analysis | `/v1/push`, `/v1/waterfall/*`, `/v1/analysis/*` and the session store |
| SD card | `POST /v1/card/program-mode` (PRG, after stopping the push), `GET /v1/card/folder?path=`, `GET`/`PUT /v1/card/file` (base64, checked against the radio's SUM; writes go in 512-byte pieces 5 ms apart), `POST /v1/card/leave` (MSM,<seconds>: the radio saves its state and reboots back to Serial mode) |
| Audio feed | `GET`/`PUT /v1/audio-feed` (AUF on or off), `POST /v1/audio-feed/next` (the next recording as a base64 WAV, or `null`; the radio deletes it once sent) |
| Raw | `POST /v1/command` for any command the data package allows |

Errors map to statuses: 404 unknown object, 405 not for this model, 409 wrong state (`NG`), 422 bad argument, 502 the radio refused, 503 not connected, 504 timeout. A timeout closes the connection, as in the library; `POST /v1/reconnect` opens it again.

`PUT /v1/push` with `interval_ms` has the radio push its state (`PSI`); while pushes arrive, `GET /v1/status` answers from the newest one with no request to the radio and says `pushed: true`. A push that goes quiet (the radio stops it after about three minutes) is armed again by the next status read; a raw `PSI,0` turns it off for good.

`GET /v1/events` is a server-sent event stream of every frame the radio pushes (`PSI`, `AST`, `PWF`) and a heartbeat.

## OpenAPI

`GET /openapi.json` describes the service, with an `x-effect` on every operation (read-only, reversible, setting, destructive, hazardous). The committed copy is `docs/openapi.json`; `npx tsx scripts/openapi.mjs --check` fails when the route table and the file disagree.

## The Python client

`python/` holds a typed Python client generated from the OpenAPI document: one method per operation, no dependencies beyond the standard library, Python 3.11 or later.

```sh
cd python && pip install -e .
```

```py
from uniden_api import APIError, Client

radio = Client("http://127.0.0.1:8000", api_key="secret")
print(radio.identity())                 # {'model': 'SDS100', 'firmware': '...'}
radio.put_v1_volume(level=6)            # one method per operation, named from the route
try:
    radio.put_v1_volume(level=99)
except APIError as e:
    print(e.status, e.error)            # 422 ArgumentError
```

Regenerate it after changing a route: `python python/generate.py` reads `docs/openapi.json` and rewrites the package. Anything the HTTP service cannot do, the client cannot either; the serial protocol itself is not exposed to Python.

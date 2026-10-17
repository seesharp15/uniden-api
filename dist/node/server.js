/**
 * The HTTP service: the handler table served from Node with `node:http`. JSON in, JSON out,
 * server-sent events on `/v1/events`, the OpenAPI document on `/openapi.json`, an optional
 * bearer token, loopback by default, and a lost connection reopened by the next request that
 * needs it (at most once every two seconds). No framework, no dependencies.
 */
import { createServer } from "node:http";
import { timingSafeEqual } from "node:crypto";
import { APIError } from "../core/errors.js";
import { frameToJson } from "../core/http/api.js";
import { openApiDocument } from "../core/http/openapi.js";
const METHODS = new Set(["GET", "PUT", "POST", "DELETE"]);
function send(res, status, body, headers = {}) {
    const text = JSON.stringify(body);
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Content-Length": Buffer.byteLength(text), ...headers });
    res.end(text);
}
function readBody(req, limit = 1 << 20) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let size = 0;
        req.on("data", (c) => {
            size += c.length;
            if (size > limit) {
                reject(new APIError(413, { error: "TooLarge", message: "The request body is too large." }));
                req.destroy();
                return;
            }
            chunks.push(c);
        });
        req.on("end", () => {
            const text = Buffer.concat(chunks).toString("utf8").trim();
            if (!text) {
                resolve(undefined);
                return;
            }
            try {
                resolve(JSON.parse(text));
            }
            catch {
                reject(new APIError(400, { error: "BadRequest", message: "The request body is not JSON." }));
            }
        });
        req.on("error", (e) => {
            reject(new APIError(400, { error: "BadRequest", message: e.message }));
        });
    });
}
function authorized(req, apiKey) {
    if (!apiKey)
        return true;
    const header = req.headers.authorization ?? "";
    const expected = Buffer.from(`Bearer ${apiKey}`);
    const got = Buffer.from(header);
    return got.length === expected.length && timingSafeEqual(got, expected);
}
/** Creates the server. Call `listen` on it; `close` stops it. */
export function createHttpServer(options) {
    const host = options.host ?? "127.0.0.1";
    const loopback = ["127.0.0.1", "localhost", "::1"].includes(host);
    if (!loopback && !options.apiKey)
        throw new Error("Serving on a non-loopback host needs an apiKey (UNIDEN_API_KEY).");
    const heartbeat = options.heartbeatMs ?? 1000;
    return createServer((req, res) => {
        void (async () => {
            const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);
            const method = (req.method ?? "GET").toUpperCase();
            try {
                if (!authorized(req, options.apiKey)) {
                    send(res, 401, { error: "Unauthorized", message: "A valid bearer token is required." }, { "WWW-Authenticate": "Bearer" });
                    return;
                }
                const api = await options.api();
                if (url.pathname === "/openapi.json" && method === "GET") {
                    send(res, 200, openApiDocument(api.routes, { version: options.version ?? "0.0.0" }));
                    return;
                }
                if (url.pathname === "/v1/events" && method === "GET") {
                    serveEvents(req, res, api, url, heartbeat);
                    return;
                }
                if (!METHODS.has(method)) {
                    send(res, 405, { error: "MethodNotAllowed", message: `${method} is not supported.` });
                    return;
                }
                const body = method === "GET" || method === "DELETE" ? undefined : await readBody(req);
                const result = await api.call(method, url.pathname + url.search, body);
                send(res, url.pathname.startsWith("/v1/monitor-lists/") && method === "PUT" && result.status === "running" ? 202 : 200, result);
            }
            catch (e) {
                const err = e instanceof APIError ? e : new APIError(500, { error: "InternalError", message: e instanceof Error ? e.message : String(e) });
                send(res, err.status, err.body);
            }
        })();
    });
}
function serveEvents(req, res, api, url, heartbeatMs) {
    const filter = url.searchParams.get("commands")?.split(",").filter(Boolean) ?? null;
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive", "X-Accel-Buffering": "no" });
    res.write(": connected\n\n");
    let dropped = 0;
    const unsubscribe = api.onFrame((frame) => {
        if (filter && !filter.includes(frame.command))
            return;
        if (res.writableNeedDrain) {
            dropped++;
            return;
        }
        res.write(`event: scanner\ndata: ${JSON.stringify({ response: frameToJson(frame), dropped })}\n\n`);
    });
    const timer = setInterval(() => {
        if (!res.writableEnded)
            res.write(": heartbeat\n\n");
    }, heartbeatMs);
    const done = () => {
        clearInterval(timer);
        unsubscribe();
        if (!res.writableEnded)
            res.end();
    };
    req.on("close", done);
    res.on("close", done);
}
//# sourceMappingURL=server.js.map
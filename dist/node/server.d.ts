/**
 * The HTTP service: the handler table served from Node with `node:http`. JSON in, JSON out,
 * server-sent events on `/v1/events`, the OpenAPI document on `/openapi.json`, an optional
 * bearer token, loopback by default, and a lost connection reopened by the next request that
 * needs it (at most once every two seconds). No framework, no dependencies.
 */
import { type Server } from "node:http";
import { type Api } from "../core/http/api.js";
export interface ServeOptions {
    host?: string;
    port?: number;
    /** When set, every request needs `Authorization: Bearer <token>`. Required for a non-loopback host. */
    apiKey?: string;
    version?: string;
    /** Called on each request to get the live API (so a reconnect can swap the connection underneath). */
    api: () => Api | Promise<Api>;
    /** Milliseconds between SSE heartbeats; default 1000. */
    heartbeatMs?: number;
}
/** Creates the server. Call `listen` on it; `close` stops it. */
export declare function createHttpServer(options: ServeOptions): Server;
//# sourceMappingURL=server.d.ts.map
/**
 * The HTTP API as one handler table, served two ways: inside a page as a function
 * `call(method, path, body)` over Web Serial, and from Node as a server. Same paths, bodies,
 * replies and errors on both. The paths and shapes are the ones RadioFreq calls today, plus the
 * routes only the retired Python service had.
 *
 * Errors are `APIError`s carrying an HTTP status and a JSON body `{ error, message, ... }`:
 * 404 no route, 422 a refused argument, 409 the radio refused or a handle went stale,
 * 502 an unreadable reply, 503 the connection is down, 504 a timeout (outcome unknown).
 */
import { type SessionStore } from "../analysis.js";
import { APIError } from "../errors.js";
import { type Frame } from "../framing.js";
import type { Scanner } from "../scanner.js";
import type { XmlNode } from "../xml.js";
export type Method = "GET" | "PUT" | "POST" | "DELETE";
export type RouteEffect = "read-only" | "reversible" | "setting" | "destructive" | "hazardous";
export interface RouteContext {
    params: Record<string, string>;
    body: Record<string, unknown>;
    query: URLSearchParams;
}
export interface Route {
    method: Method;
    path: string;
    tag: string;
    summary: string;
    /** The worst effect of the commands this route sends. */
    effect: RouteEffect;
    /** For the OpenAPI document: body fields and their meaning. */
    body?: Record<string, string>;
    queryParams?: Record<string, string>;
    handler: (ctx: RouteContext) => Promise<unknown>;
}
export interface ApiOptions {
    /** Where recorded analyses go; default in memory. */
    sessions?: SessionStore;
    /** Fills in /health: how the radio is attached and where. */
    transport?: string;
    port?: string | null;
    demo?: boolean;
    /** Called by POST /v1/connection/reconnect; absent means the owner must reopen. */
    reconnect?: () => Promise<unknown>;
    now?: () => number;
}
export interface WireReply {
    command: string;
    fields: string[];
    xml: XmlNode | null;
    binary_base64: string | null;
    raw_base64: string;
    is_error: boolean;
}
export interface ToggleJob {
    id: string;
    index: string;
    name: string;
    wanted: boolean;
    status: "running" | "done" | "timeout" | "failed";
    enabled: boolean | null;
    changed: boolean | null;
    confirmed: boolean;
    reconciled: boolean;
    message: string | null;
    started: number;
    finished: number | null;
    elapsed: number;
}
/** A frame as the API serves it. */
export declare function frameToJson(frame: Frame): WireReply;
export declare function toApiError(error: unknown): APIError;
export interface Api {
    routes: Route[];
    /** Serves one request. Rejects with an APIError. */
    call(method: Method, path: string, body?: unknown): Promise<unknown>;
    /** Every unsolicited frame, for SSE and in-page listeners. Returns an unsubscribe function. */
    onFrame(listener: (frame: Frame) => void): () => void;
    /** Stops background work (toggle jobs are left to finish; the analysis recording is closed). */
    close(): Promise<void>;
}
/** Builds the handler table over a Scanner. */
export declare function createApi(scanner: Scanner, options?: ApiOptions): Api;
/** The raw text of a frame, for logs. */
export declare function frameText(frame: Frame): string;
//# sourceMappingURL=api.d.ts.map
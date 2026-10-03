/**
 * An OpenAPI 3.1 document generated from the handler table, so other languages can generate
 * clients. Bodies are described as objects with named properties (the table carries each
 * field's meaning); replies are documented by shape name.
 */
import type { Route } from "./api.js";

export interface OpenApiOptions {
  title?: string;
  version?: string;
  description?: string;
}

export function openApiDocument(routes: readonly Route[], options: OpenApiOptions = {}): Record<string, unknown> {
  const paths: Record<string, Record<string, unknown>> = {};
  for (const r of routes) {
    const path = r.path.replace(/:([A-Za-z_]+)/g, "{$1}");
    const params: Record<string, unknown>[] = [...r.path.matchAll(/:([A-Za-z_]+)/g)].map((m) => ({ name: m[1], in: "path", required: true, schema: { type: "string" } }));
    for (const [name, description] of Object.entries(r.queryParams ?? {})) params.push({ name, in: "query", required: false, schema: { type: "string" }, description });
    const operation: Record<string, unknown> = {
      tags: [r.tag],
      summary: r.summary,
      operationId: `${r.method.toLowerCase()}_${r.path.replace(/^\//, "").replace(/[/:]+/g, "_").replace(/_+$/, "")}`,
      "x-effect": r.effect,
      parameters: params,
      responses: {
        "200": { description: "OK", content: { "application/json": { schema: {} } } },
        "4XX": { description: "Refused: 404 no route, 405 method, 409 the radio refused or a handle went stale, 422 a bad argument", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        "5XX": { description: "502 an unreadable reply, 503 the connection is down, 504 a timeout with the outcome unknown", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
      },
    };
    if (r.body) {
      operation.requestBody = {
        required: true,
        content: { "application/json": { schema: { type: "object", properties: Object.fromEntries(Object.entries(r.body).map(([k, v]) => [k, { description: v }])) } } },
      };
    }
    (paths[path] ??= {})[r.method.toLowerCase()] = operation;
  }
  return {
    openapi: "3.1.0",
    info: {
      title: options.title ?? "uniden-api scanner service",
      version: options.version ?? "0.0.0",
      description: options.description ?? "Control of a Uniden HomePatrol-family scanner over its serial protocol. One owner serializes commands; replies carry no transaction ids, so a timeout leaves the outcome unknown.",
    },
    paths,
    components: {
      schemas: {
        Error: { type: "object", required: ["error", "message"], properties: { error: { type: "string" }, message: { type: "string" } }, additionalProperties: true },
        WireReply: {
          type: "object",
          properties: { command: { type: "string" }, fields: { type: "array", items: { type: "string" } }, xml: {}, binary_base64: { type: ["string", "null"] }, raw_base64: { type: "string" }, is_error: { type: "boolean" } },
        },
      },
    },
  };
}

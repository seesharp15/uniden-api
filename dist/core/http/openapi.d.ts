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
export declare function openApiDocument(routes: readonly Route[], options?: OpenApiOptions): Record<string, unknown>;
//# sourceMappingURL=openapi.d.ts.map
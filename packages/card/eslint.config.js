// @ts-check
// The card package lints itself (the root config leaves packages/** to them), with the root's rules.
import eslint from "@eslint/js";
import tseslint from "typescript-eslint";
import globals from "globals";

export default tseslint.config(
  { ignores: ["dist/**", "node_modules/**"] },
  eslint.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: { allowDefaultProject: ["eslint.config.js"] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/consistent-type-imports": ["error", { prefer: "type-imports" }],
      "@typescript-eslint/no-unnecessary-condition": "error",
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
      "@typescript-eslint/non-nullable-type-assertion-style": "off",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrors: "none" }],
    },
  },
  {
    // Everything but the Node entry point runs unchanged in the browser, Node and a web worker.
    files: ["src/**"],
    ignores: ["src/node.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["node:*"], message: "Browser-safe code may not import Node built-ins; put it in src/node.ts." },
            { group: ["fs", "path", "os", "child_process", "net", "stream", "events", "util", "buffer", "crypto"], message: "Browser-safe code may not import Node modules." },
          ],
        },
      ],
      "no-restricted-globals": [
        "error",
        { name: "process", message: "Browser-safe code may not use process." },
        { name: "Buffer", message: "Browser-safe code may not use Buffer; use Uint8Array." },
        { name: "require", message: "ESM only." },
      ],
    },
  },
  {
    files: ["**/*.{js,mjs,cjs}"],
    ...tseslint.configs.disableTypeChecked,
    languageOptions: { globals: globals.node },
  },
);

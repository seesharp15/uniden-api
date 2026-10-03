// @ts-check
import eslint from "@eslint/js";
import tseslint from "typescript-eslint";
import globals from "globals";

/**
 * Entry points that must run unchanged in the browser, Node and a web worker.
 * They may not import Node built-ins or touch `process`, `Buffer` or `fs`.
 */
const browserSafe = ["src/core/**", "src/web/**", "src/emulator/**", "src/data/**"];

export default tseslint.config(
  // The root lint covers the library; each workspace package lints itself with its own tsconfig.
  { ignores: ["dist/**", "node_modules/**", "packages/**", "docs/**", "python/**"] },
  eslint.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: { allowDefaultProject: ["eslint.config.js", "scripts/*.mjs"] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/consistent-type-imports": ["error", { prefer: "type-imports" }],
      "@typescript-eslint/no-unnecessary-condition": "error",
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
      // `x as string` says what is asserted; `x!` does not. Keep the explicit form.
      "@typescript-eslint/non-nullable-type-assertion-style": "off",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrors: "none" }],
    },
  },
  {
    files: browserSafe,
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["node:*"], message: "Browser-safe entry points may not import Node built-ins." },
            { group: ["fs", "path", "os", "child_process", "net", "stream", "events", "util", "buffer", "crypto", "serialport"], message: "Browser-safe entry points may not import Node modules." },
          ],
        },
      ],
      "no-restricted-globals": [
        "error",
        { name: "process", message: "Browser-safe entry points may not use process." },
        { name: "Buffer", message: "Browser-safe entry points may not use Buffer; use Uint8Array." },
        { name: "require", message: "ESM only." },
      ],
    },
  },
  {
    // Plain JavaScript (the config and the Node scripts): linted, not type-checked.
    files: ["**/*.{js,mjs,cjs}"],
    ...tseslint.configs.disableTypeChecked,
    languageOptions: { globals: globals.node },
  },
);

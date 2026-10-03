import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts", "src/**/*.test.ts", "packages/*/test/**/*.test.ts"],
    environment: "node",
    // Hardware checks are opt-in: they run only when UNIDEN_API_PORT names a serial port.
    // They never raise the volume or the key beep, undo every change, and stop at the
    // first difference from the starting state. See CONTRIBUTING.md.
    env: {},
  },
});

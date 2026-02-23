import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const guideRoot = path.dirname(fileURLToPath(import.meta.url));
// Resolve openclaw source from the sibling clawdbot repo for local development.
// In a real project you would install openclaw from npm instead.
const clawdbotRoot = path.resolve(guideRoot, "../clawdbot");

export default defineConfig({
  resolve: {
    alias: [
      {
        find: "openclaw/plugin-sdk/account-id",
        replacement: path.join(clawdbotRoot, "src", "plugin-sdk", "account-id.ts"),
      },
      {
        find: "openclaw/plugin-sdk",
        replacement: path.join(clawdbotRoot, "src", "plugin-sdk", "index.ts"),
      },
    ],
  },
  test: {
    testTimeout: 30_000,
    include: ["examples/**/*.test.ts"],
  },
});

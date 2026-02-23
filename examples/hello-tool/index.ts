/**
 * hello-tool plugin — entry point
 *
 * This file shows how to register the hello_world tool with OpenClaw.
 * It imports the OpenClawPluginApi type from openclaw/plugin-sdk (the official SDK).
 *
 * To use this plugin:
 *   1. openclaw plugins install ./path/to/hello-tool
 *   2. Add to config: { "plugins": { "entries": { "hello-tool": { "enabled": true } } } }
 *
 * The agent can then call `hello_world` with params like: { "name": "Alice" }
 */

// Type-only import — does not affect runtime bundle.
// In your own project: npm install openclaw
import type { OpenClawPluginApi } from "openclaw/plugin-sdk";

import { createHelloTool } from "./src/hello-tool.js";

export default function register(api: OpenClawPluginApi) {
  api.registerTool(createHelloTool());
}

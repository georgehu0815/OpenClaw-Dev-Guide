/**
 * echo-channel plugin — entry point
 *
 * Registers the echo channel with OpenClaw.
 *
 * To use:
 *   1. openclaw plugins install ./path/to/echo-channel
 *   2. Enable in config:
 *      { "plugins": { "entries": { "echo-channel": { "enabled": true } } },
 *        "channels": { "echo": { "enabled": true, "token": "..." } } }
 */
import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
import { createEchoChannelPlugin } from "./src/echo-channel.js";

export default function register(api: OpenClawPluginApi) {
  api.registerChannel({ plugin: createEchoChannelPlugin() });
}

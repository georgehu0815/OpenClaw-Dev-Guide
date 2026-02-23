/**
 * weather plugin — entry point
 *
 * Demonstrates all plugin extension points in one plugin:
 *
 *   1. Agent tool    — `get_weather` lets the agent fetch current weather
 *   2. Hook          — `message_received` logs every inbound message
 *   3. Service       — background logger that starts/stops with the Gateway
 *   4. Gateway RPC   — `weather.status` returns log stats over WebSocket
 *
 * Install:
 *   openclaw plugins install ./path/to/full-plugin
 *
 * Config:
 *   { "plugins": {
 *       "entries": { "weather": { "enabled": true } },
 *       "slots": {
 *         "weather": { "apiKey": "...", "defaultCity": "New York" }
 *       }
 *     }
 *   }
 */
import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
import { createMessageLog, createMessageReceivedHook, createLoggerService } from "./src/message-logger.js";
import { createWeatherTool } from "./src/weather-tool.js";

export default function register(api: OpenClawPluginApi) {
  const config = (api.pluginConfig ?? {}) as { apiKey?: string; defaultCity?: string };

  // 1. Shared log (used by both the hook and the service)
  const log = createMessageLog();

  // 2. Register the get_weather agent tool
  api.registerTool(createWeatherTool(config));

  // 3. Register a lifecycle hook that logs every inbound message
  api.registerHook("message_received", createMessageReceivedHook(log));

  // 4. Register a background service that manages the log lifecycle
  api.registerService(createLoggerService(log));

  // 5. Register a custom Gateway RPC method
  api.registerGatewayMethod({
    method: "weather.status",
    handler: async ({ respond }) => {
      respond(true, {
        loggedMessages: log.entries.length,
        serviceRunning: log.started && !log.stopped,
      });
    },
  });
}

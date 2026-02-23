# 05 — Plugin

A **plugin** is a Node.js package that registers one or more extensions with OpenClaw: tools, channels, Gateway RPC methods, CLI commands, lifecycle hooks, and background services.

## Plugin anatomy

```
my-plugin/
├── openclaw.plugin.json   ← required manifest
├── package.json
├── index.ts               ← entry: export default register(api)
└── src/
    ├── my-tool.ts
    └── my-tool.test.ts
```

### 1. `openclaw.plugin.json` (required)

```json
{
  "id": "my-plugin",
  "name": "My Plugin",
  "description": "Does useful things.",
  "configSchema": {
    "type": "object",
    "additionalProperties": false,
    "properties": {
      "apiKey": { "type": "string" }
    }
  },
  "uiHints": {
    "apiKey": { "label": "API Key", "sensitive": true }
  }
}
```

**Required fields:**

- `id` — unique plugin identifier
- `configSchema` — JSON Schema for plugin config (may be empty)

**Optional fields:**

- `channels` — channel IDs this plugin registers
- `providers` — provider IDs this plugin registers
- `skills` — skill directories to load
- `kind` — `"memory"` for memory plugins
- `uiHints` — UI labels and placeholders for the Control UI

### 2. `package.json`

```json
{
  "name": "my-plugin",
  "version": "1.0.0",
  "type": "module",
  "main": "./index.js",
  "openclaw": {
    "extensions": ["./index.ts"]
  },
  "peerDependencies": {
    "openclaw": ">=2026.2"
  }
}
```

The `openclaw.extensions` array tells the installer which files to load.

### 3. `index.ts` — entry point

```typescript
import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
import { createMyTool } from "./src/my-tool.js";

export default function register(api: OpenClawPluginApi) {
  // Read your plugin config
  const config = api.pluginConfig as { apiKey?: string };

  // Register a tool
  api.registerTool(createMyTool(config));

  // Register a Gateway RPC method
  api.registerGatewayMethod({
    method: "my_plugin.ping",
    handler: async ({ respond }) => {
      respond(true, { pong: true });
    },
  });
}
```

## Plugin API reference

All methods on `OpenClawPluginApi`:

```typescript
interface OpenClawPluginApi {
  // Identity
  readonly id: string;
  readonly name: string;
  readonly pluginConfig: unknown;

  // Tools
  registerTool(
    tool: AnyAgentTool | OpenClawPluginToolFactory,
    options?: { optional?: boolean; names?: string[] }
  ): void;

  // Channels
  registerChannel(options: { plugin: ChannelPlugin }): void;

  // Gateway RPC methods
  registerGatewayMethod(registration: { method: string; handler: GatewayRequestHandler }): void;

  // HTTP routes
  registerHttpRoute(options: { path: string; handler: HttpRouteHandler }): void;

  // CLI commands
  registerCli(register: CliRegistrar, metadata: { commands: string[] }): void;

  // Lifecycle hooks
  registerHook<K extends PluginHookName>(
    hookName: K,
    handler: PluginHookHandlerMap[K],
    options?: { priority?: number }
  ): void;

  // Background services
  registerService(service: OpenClawPluginService): void;

  // Provider auth (for model provider plugins)
  registerProvider(provider: ProviderPlugin): void;
}
```

## Hook system

Hooks let plugins intercept agent lifecycle events. Available hooks:

| Hook name | When it fires |
|-----------|--------------|
| `before_agent_start` | Before each agent run starts |
| `agent_end` | After each agent run completes |
| `message_received` | When a message arrives on any channel |
| `message_sending` | Before a message is delivered |
| `message_sent` | After a message is delivered |
| `before_tool_call` | Before a tool is invoked |
| `after_tool_call` | After a tool returns |
| `session_start` | When a new session begins |
| `session_end` | When a session ends |
| `gateway_start` | When the Gateway starts |
| `gateway_stop` | When the Gateway stops |
| `llm_input` | Before sending to the LLM |
| `llm_output` | After receiving from the LLM |

Example — log every received message:

```typescript
api.registerHook("message_received", async (event, ctx) => {
  console.log(`[${ctx.channel}] message from ${event.from}: ${event.text}`);
});
```

## Background services

Register a long-running service that starts and stops with the Gateway:

```typescript
api.registerService({
  id: "my-service",
  async start(ctx) {
    console.log("starting my-service, workspace:", ctx.workspaceDir);
    // start timers, watchers, etc.
  },
  async stop(ctx) {
    // clean up
  },
});
```

## Installing a plugin

```bash
# From npm
openclaw plugins install my-plugin

# From a local path (development)
openclaw plugins install ./path/to/my-plugin

# List installed plugins
openclaw plugins list

# Uninstall
openclaw plugins uninstall my-plugin
```

After installing, add the plugin to your config:

```json5
{
  plugins: {
    entries: {
      "my-plugin": { enabled: true }
    }
  }
}
```

## Running tests

Use Vitest to test plugin logic. Mock the `OpenClawPluginApi`:

```typescript
import { describe, it, expect, vi } from "vitest";
import { createMyTool } from "../src/my-tool.js";

function makeApi() {
  return {
    id: "my-plugin",
    pluginConfig: { apiKey: "test-key" },
    registerTool: vi.fn(),
    registerHook: vi.fn(),
    // …other no-op methods
  };
}

describe("my-tool", () => {
  it("returns expected output", async () => {
    const tool = createMyTool({});
    const result = await tool.execute("call-1", { input: "hello" });
    expect(result.content[0].text).toBe("hello");
  });
});
```

## Full examples

- [examples/hello-tool/](./examples/hello-tool/) — minimal tool plugin
- [examples/echo-channel/](./examples/echo-channel/) — channel plugin
- [examples/full-plugin/](./examples/full-plugin/) — tool + hook + service + Gateway RPC

## See also

- [Agent tools guide](./04-agent.md)
- [Channel plugin guide](./03-channel.md)
- [CLI extension guide](./06-cli.md)

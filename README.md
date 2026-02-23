# OpenClaw Developer Guide

A practical guide to using and extending [OpenClaw](https://openclaw.ai) — the self-hosted AI agent gateway.

OpenClaw connects chat apps (WhatsApp, Telegram, Discord, iMessage, …) to AI coding agents. This guide covers how to configure it, build plugins, add channels, write agent tools, and extend the CLI.

## What's in this guide

| Document | Topic |
|----------|-------|
| [01-architecture.md](./01-architecture.md) | System overview, layers, wire protocol |
| [02-gateway.md](./02-gateway.md) | Gateway startup, RPC methods, WebSocket client |
| [03-channel.md](./03-channel.md) | Building a channel plugin |
| [04-agent.md](./04-agent.md) | Agent config, tools, workspace |
| [05-plugin.md](./05-plugin.md) | Full plugin development (tool + hook + service + RPC) |
| [06-cli.md](./06-cli.md) | CLI usage and adding commands |

## Working examples

Each example has a README comment explaining what it shows, standalone source code, and tests you can run.

| Example | What it demonstrates |
|---------|---------------------|
| [examples/hello-tool/](./examples/hello-tool/) | Minimal agent tool plugin |
| [examples/gateway-client/](./examples/gateway-client/) | Raw Gateway WebSocket protocol helpers |
| [examples/echo-channel/](./examples/echo-channel/) | Channel plugin with config, outbound send |
| [examples/full-plugin/](./examples/full-plugin/) | Tool + hook + service + Gateway RPC in one plugin |

### Run the examples' tests

```bash
npm install
npm test
```

All 42 tests pass.

## Prerequisites

- **Node.js >= 22**
- **OpenClaw** installed: `npm install -g openclaw@latest`

## Quick start

```bash
# Install OpenClaw
npm install -g openclaw@latest

# Run the guided setup wizard
openclaw onboard

# Start the Gateway
openclaw gateway
```

The Control UI opens at http://127.0.0.1:18789.

## Building your first plugin

1. Create a plugin directory:

```bash
mkdir my-plugin && cd my-plugin
```

2. Create `openclaw.plugin.json`:

```json
{
  "id": "my-plugin",
  "configSchema": { "type": "object", "additionalProperties": false, "properties": {} }
}
```

3. Create `index.js` (or `index.ts`):

```js
export default function register(api) {
  api.registerTool({
    name: "say_hello",
    label: "Say Hello",
    description: "Greets the user.",
    parameters: {
      type: "object",
      properties: { name: { type: "string" } },
      required: ["name"]
    },
    async execute(_id, params) {
      return { content: [{ type: "text", text: `Hello, ${params.name}!` }], details: {} };
    }
  });
}
```

4. Install the plugin:

```bash
openclaw plugins install ./my-plugin
```

5. Enable in config:

```bash
openclaw config set plugins.entries.my-plugin.enabled true
```

The agent can now call `say_hello`.

## How the source truth relates to this guide

This guide is written against the OpenClaw source at `../clawdbot`.

- The vitest config in this repo uses path aliases so the examples resolve `openclaw/plugin-sdk` types from the local source.
- In a real plugin project you would install `openclaw` from npm and import directly.
- The example tests are intentionally self-contained — they test pure logic without requiring a running Gateway.

## New structure

guide-openclaw/
├── README.md                    ← navigation hub + quick start
├── 01-architecture.md           ← system layers, wire protocol, extension points
├── 02-gateway.md                ← startup, RPC methods, events, custom RPCs
├── 03-channel.md                ← ChannelPlugin interface, config schema
├── 04-agent.md                  ← workspace files, multi-agent, tool factories
├── 05-plugin.md                 ← full plugin API: tools, hooks, services, CLI
├── 06-cli.md                    ← built-in commands + adding CLI extensions
├── package.json / vitest.config.ts / tsconfig.json
└── examples/
    ├── hello-tool/              ← minimal agent tool (4 tests)
    ├── gateway-client/          ← WS protocol helpers (14 tests)
    ├── echo-channel/            ← channel plugin (12 tests)
    └── full-plugin/             ← tool + hook + service + RPC (12 tests)
Tests
42 tests, all passing — run with npm install && npm test.

Each example is self-contained: pure logic with no framework runtime dependency, tested via Vitest. The vitest.config.ts aliases openclaw/plugin-sdk to the local clawdbot source so type imports work without a global install.

## Source reference

Key paths in the OpenClaw source (`../clawdbot`):

```
src/
  gateway/          Gateway server, RPC methods, WebSocket protocol
  channels/         Channel framework + built-in channel adapters
  agents/           Agent runtime, tools, sessions
  plugins/          Plugin loader, registry, lifecycle
  plugin-sdk/       Public SDK exports (types + helpers)
  cli/              CLI commands and program structure
docs/
  gateway/          Gateway configuration, protocol, security
  channels/         Per-channel setup guides
  concepts/         Architecture, agent runtime, sessions
  plugins/          Plugin manifest reference, agent tools
```

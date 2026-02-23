# 01 — Architecture Overview

OpenClaw is a self-hosted gateway that connects chat apps to AI coding agents. Understanding its architecture helps you know where to extend it.

## Layers

```
┌──────────────────────────────────────────────────────────────────┐
│                     Client Layer                                  │
│   CLI  │  WebChat  │  macOS App  │  iOS / Android Nodes          │
└──────────────────────────────────────────────────────────────────┘
                              │  WebSocket / HTTP
                              ▼
┌──────────────────────────────────────────────────────────────────┐
│                  Gateway (Control Plane)                          │
│   WS Server  │  HTTP API  │  Channel Manager  │  Plugin Manager  │
└──────────────────────────────────────────────────────────────────┘
        │                    │                       │
        ▼                    ▼                       ▼
┌──────────────┐   ┌──────────────────┐   ┌──────────────────────┐
│   Channels   │   │  Agent Runtime   │   │   Plugins            │
│  WhatsApp    │   │  (pi-agent-core) │   │  tools / hooks /     │
│  Telegram    │   │  sessions        │   │  channels / CLI      │
│  Discord     │   │  tools           │   │                      │
│  …           │   │  skills          │   │                      │
└──────────────┘   └──────────────────┘   └──────────────────────┘
```

## Core Components

| Component | Source path | Responsibility |
|-----------|-------------|----------------|
| **Gateway** | `src/gateway/` | WebSocket + HTTP control plane, routing, auth |
| **Channels** | `src/channels/`, `src/{whatsapp,telegram,…}/` | Per-platform message adapters |
| **Agent Runtime** | `src/agents/` | Session management, tool execution, model calls |
| **Plugin SDK** | `src/plugin-sdk/`, `src/plugins/` | Extension registration and lifecycle |
| **CLI** | `src/cli/` | `openclaw` command-line interface |

## Wire Protocol

The Gateway speaks a JSON WebSocket protocol. Every message is either a **request**, **response**, or **event**:

```
Client → Gateway:  { type: "req",   id, method, params }
Gateway → Client:  { type: "res",   id, ok, payload | error }
Gateway → Client:  { type: "event", event, payload, seq? }
```

The first frame from any client **must** be a `connect` request:

```json
{
  "type": "req",
  "id": "1",
  "method": "connect",
  "params": {
    "version": "2026.2",
    "auth": { "token": "optional-gateway-token" },
    "deviceId": "my-client-id"
  }
}
```

## Configuration

OpenClaw reads `~/.openclaw/openclaw.json` (JSON5). Missing keys use safe defaults. The Gateway watches the file and hot-reloads most settings without a restart.

```json5
// ~/.openclaw/openclaw.json — minimal working config
{
  agents: {
    defaults: { workspace: "~/.openclaw/workspace" }
  },
  channels: {
    whatsapp: { allowFrom: ["+15555550123"] }
  }
}
```

## Extension Points

You can extend OpenClaw in five ways:

| What you build | API entry point | Guide |
|----------------|-----------------|-------|
| **Agent tool** | `api.registerTool(...)` | [04-agent.md](./04-agent.md) |
| **Channel** | `api.registerChannel(...)` | [03-channel.md](./03-channel.md) |
| **Gateway RPC method** | `api.registerGatewayMethod(...)` | [02-gateway.md](./02-gateway.md) |
| **Plugin (bundle)** | export `default function register(api)` | [05-plugin.md](./05-plugin.md) |
| **CLI command** | `api.registerCli(...)` | [06-cli.md](./06-cli.md) |

## Next steps

- [02-gateway.md](./02-gateway.md) — connect to the Gateway and call RPC methods
- [03-channel.md](./03-channel.md) — build a channel plugin
- [04-agent.md](./04-agent.md) — configure agents and write tools
- [05-plugin.md](./05-plugin.md) — package everything as a plugin
- [06-cli.md](./06-cli.md) — extend the CLI

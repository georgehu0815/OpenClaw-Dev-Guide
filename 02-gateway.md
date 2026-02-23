# 02 — Gateway

The Gateway is the single long-lived process that owns all connections. It exposes a **WebSocket + HTTP** control plane on `127.0.0.1:18789` by default.

## Starting the Gateway

```bash
# Install
npm install -g openclaw@latest

# Start (interactive, foreground)
openclaw gateway

# Start with explicit port and auth token
openclaw gateway --port 18789 --token my-secret
```

### Required config

Set at minimum an agent workspace:

```bash
openclaw config set agents.defaults.workspace ~/.openclaw/workspace
```

Or edit `~/.openclaw/openclaw.json` directly.

## Connecting with the built-in Client

OpenClaw ships a typed `GatewayClient` you can import in Node.js:

```typescript
import { GatewayClient } from "openclaw";

const client = new GatewayClient({ url: "ws://127.0.0.1:18789" });
client.start();

// Listen for events
client.on("event", (frame) => {
  console.log("event:", frame.event, frame.payload);
});

// Send a request
const result = await client.request("health", {});
console.log("health:", result);
```

## RPC via CLI

Every RPC method is reachable from the command line:

```bash
# Health check
openclaw gateway call health

# Get current config
openclaw gateway call config.get --params '{}'

# Patch config
openclaw gateway call config.patch --params '{
  "raw": "{ channels: { telegram: { enabled: true } } }",
  "baseHash": "<hash-from-config.get>"
}'

# Send a message
openclaw gateway call send --params '{
  "to": "telegram:dm:123456789",
  "text": "Hello from the guide!"
}'

# Start an agent run
openclaw gateway call agent --params '{
  "message": "What time is it?",
  "sessionKey": "agent:main:telegram:dm:123456789"
}'
```

## Key RPC Methods

| Method | Purpose |
|--------|---------|
| `connect` | Handshake (required first frame) |
| `health` | Gateway + channel health snapshot |
| `status` | System status summary |
| `send` | Send a message on a channel |
| `agent` | Start an agent run and stream the response |
| `config.get` | Read the current config |
| `config.patch` | Merge a partial update into config |
| `config.apply` | Replace the entire config |
| `sessions.list` | List active sessions |
| `channels.list` | List configured channels |
| `models.list` | List available models |

## Events

The Gateway pushes events to all connected clients. Important event types:

| Event | Payload summary |
|-------|-----------------|
| `tick` | Heartbeat timestamp |
| `health` | Updated health snapshot |
| `presence` | Channel presence change |
| `agent` | Streaming agent output chunk |
| `shutdown` | Gateway is about to stop |

## Adding a Custom RPC Method via Plugin

Plugins can register new RPC methods:

```typescript
// In your plugin's register() function
api.registerGatewayMethod({
  method: "my_plugin.echo",
  handler: async ({ respond, params }) => {
    respond(true, { echoed: params });
  },
});
```

The method is then callable like any built-in:

```bash
openclaw gateway call my_plugin.echo --params '{"msg": "hello"}'
```

See the full plugin example in [examples/full-plugin/](./examples/full-plugin/).

## Auth and Security

Set a shared token to require authentication:

```json5
// ~/.openclaw/openclaw.json
{
  "gateway": {
    "auth": { "token": "my-secret" }
  }
}
```

Or via env var: `OPENCLAW_GATEWAY_TOKEN=my-secret openclaw gateway`

Clients must include the token in `connect.params.auth.token`.

```bash
# CLI auto-reads OPENCLAW_GATEWAY_TOKEN
OPENCLAW_GATEWAY_TOKEN=my-secret openclaw gateway call health
```

## See also

- [Architecture overview](./01-architecture.md)
- [Full example: gateway-client](./examples/gateway-client/)
- [Full example: full-plugin](./examples/full-plugin/) — adding a custom RPC method

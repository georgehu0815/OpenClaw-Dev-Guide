# echo-channel

Example channel plugin that demonstrates the minimal `ChannelPlugin` shape.
Every outbound send is recorded in-memory instead of calling a real messaging
API — making it straightforward to unit-test.

Use this as a template for any new channel (Telegram, Slack, email, SMS, etc.).

## What it demonstrates

| File | Concept |
|---|---|
| [src/echo-channel.ts](src/echo-channel.ts) | `meta`, `capabilities`, `config.resolve`, `outbound.send` |
| [index.ts](index.ts) | `api.registerChannel({ plugin })` |
| [openclaw.plugin.json](openclaw.plugin.json) | Manifest with `channels` array and `configSchema` |
| [src/echo-channel.test.ts](src/echo-channel.test.ts) | Tests for config resolution, sending, and plugin shape |

### ChannelPlugin shape at a glance

```ts
{
  id: "echo",
  meta:         { id, label, selectionLabel, docsPath, blurb },
  capabilities: { inbound, outbound, groups, media, ... },
  config:       { resolve(rawConfig) → ResolvedConfig },
  outbound:     { send(context, to, message) → Promise<void> },
}
```

---

## Run the tests

```bash
# From the guide-openclaw root
npm install
npm test
```

To run only this example's tests:

```bash
npm test -- --reporter=verbose examples/echo-channel
```

Expected output:

```
✓ resolveEchoConfig > returns null when config is missing
✓ resolveEchoConfig > returns null when echo section missing
✓ resolveEchoConfig > resolves enabled and token
✓ resolveEchoConfig > defaults token to empty string
✓ resolveEchoConfig > treats non-true enabled as false
✓ createEchoSender > records a sent message
✓ createEchoSender > throws when channel is disabled
✓ createEchoSender > defaults text to empty string when not provided
✓ createEchoChannelPlugin > has expected shape
✓ createEchoChannelPlugin > config.resolve returns disabled config for empty input
✓ createEchoChannelPlugin > config.resolve picks up channel config
✓ createEchoChannelPlugin > outbound.send records the message
```

---

## Install as an OpenClaw plugin

```bash
openclaw plugins install ./examples/echo-channel
```

---

## Configure

Add two sections to your OpenClaw config:

1. **Enable the plugin** in `plugins.entries`
2. **Configure the channel** in `channels.echo`

```json
{
  "plugins": {
    "entries": {
      "echo-channel": { "enabled": true }
    }
  },
  "channels": {
    "echo": {
      "enabled": true,
      "token": "any-string-you-like"
    }
  }
}
```

Restart the gateway after saving.

### Config fields

| Field | Type | Required | Description |
|---|---|---|---|
| `channels.echo.enabled` | boolean | yes | Must be `true` to allow sends |
| `channels.echo.token` | string | no | Passed through to every outbound send |

---

## Verify the channel is registered

### CLI

```bash
openclaw channels list
```

Look for `echo` in the output:

```
echo   Echo   outbound=true  inbound=false
```

### Gateway RPC

```jsonc
// Request
{ "type": "req", "id": "1", "method": "status" }

// Response — channels[] should include "echo"
{ "type": "res", "id": "1", "ok": true, "payload": { "channels": ["echo"] } }
```

---

## Send a test message

Use the OpenClaw CLI or any gateway client to trigger an outbound send through
the echo channel:

```bash
openclaw send --channel echo --to "user:test" --text "Hello from echo"
```

Because the echo channel records sends in-memory rather than calling an external
API, there is no visible output on the recipient side — the send is simply
acknowledged without error. To observe sends during development, add a
`console.log` inside `createEchoSender` or inject a spy in your tests:

```ts
const sent: SentMessage[] = [];
const plugin = createEchoChannelPlugin(sent);

await plugin.outbound.send(
  { resolved: { enabled: true, token: "test" } },
  "user:alice",
  { text: "hi" },
);

console.log(sent); // [{ to: "user:alice", text: "hi", token: "test" }]
```

---

## Key patterns to copy

```ts
// 1. Config resolution — safely extract channel config from global config
export function resolveEchoConfig(raw: unknown): EchoChannelConfig | null {
  const echo = (raw as any)?.channels?.echo;
  if (!echo) return null;
  return { enabled: echo.enabled === true, token: echo.token ?? "" };
}

// 2. Sender factory — receives resolved config, not raw config
export function createEchoSender(sent: SentMessage[]) {
  return async (resolved: EchoChannelConfig, to: string, msg: { text?: string }) => {
    if (!resolved.enabled) throw new Error("echo channel is not enabled");
    sent.push({ to, text: msg.text ?? "", token: resolved.token });
  };
}

// 3. Registration
export default function register(api: OpenClawPluginApi) {
  api.registerChannel({ plugin: createEchoChannelPlugin() });
}
```

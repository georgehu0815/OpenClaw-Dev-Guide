# hello-tool

Minimal example: an agent tool called `hello_world` that greets a person by name.

Use this as a starting point when building any agent tool. The implementation has
**no runtime dependency on openclaw** — only the `index.ts` entry point imports
the SDK type. This means the core logic is easy to unit-test in isolation.

## What it demonstrates

| File | Concept |
|---|---|
| [src/hello-tool.ts](src/hello-tool.ts) | TypeBox parameter schema, tool factory pattern, result shape |
| [index.ts](index.ts) | `api.registerTool()` — wiring a tool into OpenClaw |
| [openclaw.plugin.json](openclaw.plugin.json) | Plugin manifest with `id`, `name`, `description`, `configSchema` |
| [src/hello-tool.test.ts](src/hello-tool.test.ts) | Unit tests that run without a running gateway |

---

## Run the tests

Tests live at the repo root and cover all examples at once.

```bash
# From the guide-openclaw root
npm install
npm test
```

To run only this example's tests:

```bash
npm test -- --reporter=verbose examples/hello-tool
```

Expected output:

```
✓ hello_world tool > greets by name
✓ hello_world tool > trims whitespace from name
✓ hello_world tool > throws on empty name
✓ hello_world tool > exposes expected tool metadata
```

---

## Install as an OpenClaw plugin

```bash
openclaw plugins install ./examples/hello-tool
```

Or install from a published npm package:

```bash
openclaw plugins install @your-org/hello-tool
```

After installing, enable it in your OpenClaw config file (`~/.openclaw/config.json`
or wherever your config lives):

```json
{
  "plugins": {
    "entries": {
      "hello-tool": { "enabled": true }
    }
  }
}
```

Restart the gateway (or run `openclaw restart`) for the plugin to load.

---

## Verify the tool is registered

### Via the CLI

```bash
openclaw tools list
```

Look for `hello_world` in the output:

```
hello_world   Hello World   Greets a person by name.
```

### Via a gateway health/status call

Connect to the gateway WebSocket and call `status`:

```jsonc
// Send
{ "type": "req", "id": "1", "method": "status" }

// Receive — look for hello_world in tools[]
{ "type": "res", "id": "1", "ok": true, "payload": { "tools": ["hello_world", ...] } }
```

---

## Try the tool manually

Once the gateway is running, invoke `hello_world` from any connected operator
client or from the agent session. Send a tool-call with:

```json
{ "name": "Alice" }
```

Expected tool response:

```json
{
  "content": [{ "type": "text", "text": "Hello, Alice!" }],
  "details": { "greeting": "Hello, Alice!" }
}
```

---

## Key patterns to copy

```ts
// 1. Tool factory — keep business logic decoupled from openclaw
export function createHelloTool() {
  return {
    name: "hello_world",
    parameters: HelloToolParams,     // TypeBox schema
    async execute(_callId, params) { // _callId is always the first arg
      return {
        content: [{ type: "text", text: `Hello, ${params.name}!` }],
        details: { greeting: `Hello, ${params.name}!` },
      };
    },
  };
}

// 2. Registration in index.ts
export default function register(api: OpenClawPluginApi) {
  api.registerTool(createHelloTool());
}
```

# gateway-client

Low-level WebSocket RPC helper that shows the raw wire protocol used by the
OpenClaw Gateway.

Use this to understand what a gateway client sends and receives over WebSocket,
or as the foundation for a custom automation script. In production code you
would normally use the higher-level `GatewayClient` from `openclaw` directly;
this example teaches you what it does under the hood.

## What it demonstrates

| File | Concept |
|---|---|
| [src/gateway-rpc.ts](src/gateway-rpc.ts) | Frame types, `buildRequest`, `buildConnect`, `parseFrame`, response predicates |
| [src/gateway-rpc.test.ts](src/gateway-rpc.test.ts) | Unit tests for frame helpers — no live gateway required |

### Wire protocol at a glance

```
Client → Gateway   { "type": "req",   "id": "1", "method": "connect", "params": {...} }
Gateway → Client   { "type": "res",   "id": "1", "ok": true,  "payload": {...} }
Gateway → Client   { "type": "event", "event": "tick", "payload": {...} }
```

Every session starts with a `connect` request. The gateway rejects further
requests until the handshake completes with `ok: true`.

---

## Run the tests

```bash
# From the guide-openclaw root
npm install
npm test
```

To run only this example's tests:

```bash
npm test -- --reporter=verbose examples/gateway-client
```

Expected output:

```
✓ buildRequest > returns a req frame with the correct method
✓ buildRequest > assigns a unique id each call
✓ buildRequest > omits params key when not provided
✓ buildConnect > builds a connect request with defaults
✓ buildConnect > includes auth token when provided
✓ buildConnect > omits auth when no token
✓ parseFrame > parses a res frame
✓ parseFrame > parses an event frame
✓ parseFrame > throws on invalid JSON
✓ parseFrame > throws when type is missing
✓ isOkResponse / isErrorResponse > identifies a matching ok response
✓ isOkResponse / isErrorResponse > identifies a matching error response
✓ isOkResponse / isErrorResponse > does not match on wrong id
✓ isOkResponse / isErrorResponse > does not match on event frames
```

---

## Connect to a live gateway

This example has no plugin manifest — it is a helper library, not a plugin.
Copy the helpers into a script and run it against a local gateway.

### Prerequisites

- OpenClaw gateway running locally (`openclaw start` or `openclaw gateway:dev`)
- `OPENCLAW_GATEWAY_TOKEN` set (or pass `token` explicitly)
- Node.js ≥ 22 with WebSocket support (built-in via `WebSocket` global or `ws` package)

### Minimal connection script

```ts
// scripts/check-gateway.mts
import { buildConnect, parseFrame, isOkResponse } from "../examples/gateway-client/src/gateway-rpc.js";

const ws = new WebSocket("ws://127.0.0.1:3000");

ws.addEventListener("open", () => {
  const req = buildConnect({ token: process.env.OPENCLAW_GATEWAY_TOKEN });
  ws.send(JSON.stringify(req));

  // Also queue a health request
  const health = { type: "req", id: "2", method: "health" };
  ws.send(JSON.stringify(health));
});

ws.addEventListener("message", (ev) => {
  const frame = parseFrame(ev.data as string);

  if (isOkResponse(frame, "1")) {
    console.log("Connected:", frame.payload);
  }
  if (isOkResponse(frame, "2")) {
    console.log("Health:", frame.payload);
    ws.close();
  }
});
```

Run it:

```bash
OPENCLAW_GATEWAY_TOKEN=your-token node --experimental-strip-types scripts/check-gateway.mts
```

### Verify the gateway is healthy

```bash
# If openclaw CLI is installed:
openclaw health

# Or using curl (HTTP fallback if enabled):
curl http://127.0.0.1:3000/health
```

---

## Key patterns to copy

```ts
// Build a connect frame (always the first message)
const connectFrame = buildConnect({ token: "my-secret" });
// { type: "req", id: "1", method: "connect", params: { version: "2026.2", auth: { token: "my-secret" }, deviceId: "guide-client" } }

// Build any RPC request
const req = buildRequest("health", { probe: false });
// { type: "req", id: "2", method: "health", params: { probe: false } }

// Parse an incoming message
const frame = parseFrame(ws.data);

// Route by response type
if (isOkResponse(frame, req.id))    { /* success */ }
if (isErrorResponse(frame, req.id)) { console.error(frame.error?.message); }
if (frame.type === "event")         { /* server-push event */ }
```

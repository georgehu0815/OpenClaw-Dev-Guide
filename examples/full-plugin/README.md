# full-plugin (Weather Plugin)

Complete example that exercises every major OpenClaw plugin extension point in
one self-contained plugin:

| Extension point | What it does |
|---|---|
| **Agent tool** (`get_weather`) | Lets the agent fetch weather for a city |
| **Lifecycle hook** (`message_received`) | Logs every inbound message to an in-memory list |
| **Background service** | Manages the log's start/stop lifecycle alongside the gateway |
| **Custom gateway method** (`weather.status`) | Returns log stats over WebSocket |

Use this as a reference when you need more than a single extension point.

## File map

| File | Concept |
|---|---|
| [src/weather-tool.ts](src/weather-tool.ts) | Tool factory with injectable fetcher for testability |
| [src/message-logger.ts](src/message-logger.ts) | Hook handler + service with shared in-memory log |
| [index.ts](index.ts) | Wires all extension points via `OpenClawPluginApi` |
| [openclaw.plugin.json](openclaw.plugin.json) | Manifest with `configSchema` and `uiHints` |
| [src/plugin.test.ts](src/plugin.test.ts) | Unit tests for all three components |

---

## Run the tests

```bash
# From the guide-openclaw root
npm install
npm test
```

To run only this example's tests:

```bash
npm test -- --reporter=verbose examples/full-plugin
```

Expected output:

```
✓ get_weather tool > returns a weather report for the given city
✓ get_weather tool > falls back to defaultCity when city param is omitted
✓ get_weather tool > uses defaultCity 'London' when config provides no default
✓ get_weather tool > respects imperial units
✓ get_weather tool > exposes expected metadata
✓ get_weather tool > propagates fetcher errors
✓ message_received hook > records incoming messages
✓ message_received hook > defaults missing fields to 'unknown'
✓ message_received hook > records receivedAt as ISO string
✓ logger service > sets started on start()
✓ logger service > sets stopped on stop()
✓ logger service > has the expected service id
```

---

## Install as an OpenClaw plugin

```bash
openclaw plugins install ./examples/full-plugin
```

---

## Configure

```json
{
  "plugins": {
    "entries": {
      "weather": { "enabled": true }
    },
    "slots": {
      "weather": {
        "apiKey": "your-weather-api-key",
        "defaultCity": "New York"
      }
    }
  }
}
```

Restart the gateway after saving.

### Config fields

| Field | Type | Required | Description |
|---|---|---|---|
| `apiKey` | string | no | API key for your weather provider |
| `defaultCity` | string | no | City used when `get_weather` is called without a `city` param. Defaults to `"London"` |

> **Note:** The example's `defaultWeatherFetcher` intentionally throws with a
> helpful error message — you must replace it with a real API call (e.g.
> OpenWeatherMap) before using `get_weather` in production. For testing,
> inject a mock fetcher as shown in the tests.

---

## Verify each extension point

### 1. Agent tool — `get_weather`

```bash
openclaw tools list
```

Expected:

```
get_weather   Get Weather   Get the current weather for a city. Default city: New York.
```

Invoke from an agent session:

```json
{ "city": "Paris", "units": "metric" }
```

Expected tool response (with a real fetcher):

```json
{
  "content": [{ "type": "text", "text": "Weather in Paris: 14°C, overcast clouds. (2026-02-22T...)" }],
  "details": { "city": "Paris", "temperature": 14, "units": "metric", ... }
}
```

### 2. Lifecycle hook — `message_received`

Send any message through a connected channel. The hook fires automatically;
you can confirm it is running by checking the gateway method below.

### 3. Background service — `weather-message-logger`

```bash
openclaw services list
```

Expected:

```
weather-message-logger   running
```

The service starts when the gateway starts and stops when the gateway stops.

### 4. Custom gateway method — `weather.status`

Connect to the gateway WebSocket and call:

```jsonc
// Request
{ "type": "req", "id": "1", "method": "weather.status" }

// Response
{
  "type": "res",
  "id": "1",
  "ok": true,
  "payload": {
    "loggedMessages": 3,
    "serviceRunning": true
  }
}
```

`loggedMessages` increments for each message received since the gateway started.
`serviceRunning` is `true` while the gateway is up.

---

## Uninstall

```bash
openclaw plugins uninstall weather
```

Remove the `plugins.entries.weather` and `plugins.slots.weather` sections from
your config, then restart.

---

## Key patterns to copy

### Injectable fetcher for testability

```ts
// Production
export function createWeatherTool(config, fetch = defaultWeatherFetcher) { ... }

// In tests — replace the fetcher with a vi.fn()
const fetcher = vi.fn(async (city, units) => ({ city, temperature: 22, ... }));
const tool = createWeatherTool({}, fetcher);
```

### Shared state between hook and service

```ts
// index.ts
const log = createMessageLog();              // shared reference
api.registerHook("message_received", createMessageReceivedHook(log));
api.registerService(createLoggerService(log));

// Both the hook and the service read/write the same `log` object
```

### Reading plugin config in register()

```ts
export default function register(api: OpenClawPluginApi) {
  const config = (api.pluginConfig ?? {}) as { apiKey?: string; defaultCity?: string };
  api.registerTool(createWeatherTool(config));
}
```

### Custom gateway RPC method

```ts
api.registerGatewayMethod({
  method: "weather.status",
  handler: async ({ respond }) => {
    respond(true, { loggedMessages: log.entries.length });
  },
});
```

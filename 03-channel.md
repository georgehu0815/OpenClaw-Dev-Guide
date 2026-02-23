# 03 — Channel Plugin

A **channel** is a messaging platform connector (WhatsApp, Telegram, Discord, …). You can add a new channel by writing a plugin that implements the `ChannelPlugin` interface.

## Built-in channels

| Channel | Config key |
|---------|------------|
| WhatsApp | `channels.whatsapp` |
| Telegram | `channels.telegram` |
| Discord | `channels.discord` |
| Slack | `channels.slack` |
| Signal | `channels.signal` |
| iMessage | `channels.imessage` |

More channels (Matrix, Mattermost, MS Teams, LINE, …) are available as extension packages.

## Anatomy of a Channel Plugin

```typescript
import type { ChannelPlugin } from "openclaw/plugin-sdk";

const myChannel: ChannelPlugin = {
  // Unique ID for this channel
  id: "my-channel",

  // Display metadata
  meta: {
    id: "my-channel",
    label: "My Channel",
    selectionLabel: "My Channel",
    docsPath: "/channels/my-channel",
    blurb: "Connect to My Channel platform",
  },

  // What this channel supports
  capabilities: {
    inbound: true,  // can receive messages
    outbound: true, // can send messages
    groups: false,  // no group chat support
  },

  // Config adapter: extract typed config from the global config
  config: {
    resolve: (config) => {
      const ch = config?.channels?.["my-channel"] as Record<string, unknown> | undefined;
      return { enabled: !!ch?.enabled, token: (ch?.token as string) ?? "" };
    },
  },

  // Outbound: send a message to a recipient
  outbound: {
    send: async (context, target, message) => {
      // context.resolved is whatever config.resolve() returned
      const { token } = context.resolved as { token: string };
      // … call the platform API here …
      console.log(`[my-channel] send to ${target}: ${message.text}`);
    },
  },
};

export default myChannel;
```

## Registering the Channel in a Plugin

```typescript
// index.ts — plugin entry point
import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
import myChannel from "./src/my-channel.js";

export default function register(api: OpenClawPluginApi) {
  api.registerChannel({ plugin: myChannel });
}
```

### openclaw.plugin.json

```json
{
  "id": "my-channel",
  "name": "My Channel",
  "description": "Connector for My Channel platform",
  "channels": ["my-channel"],
  "configSchema": {
    "type": "object",
    "additionalProperties": false,
    "properties": {
      "my-channel": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "enabled": { "type": "boolean" },
          "token":   { "type": "string"  }
        }
      }
    }
  }
}
```

## Channel Config Schema

The `configSchema` in `openclaw.plugin.json` tells OpenClaw what keys your channel adds to `channels.*`. This is validated at startup — missing or mismatched schemas cause a config error.

## Inbound: Receiving Messages

For inbound messages, implement the `gateway` adapter:

```typescript
const myChannel: ChannelPlugin = {
  // …
  gateway: {
    // Called when the Gateway starts
    start: async (ctx) => {
      // Connect to the platform and emit inbound messages
      myPlatformClient.on("message", (msg) => {
        ctx.emit({
          channel: "my-channel",
          accountId: "default",
          from: msg.senderId,
          text: msg.text,
          chatType: "dm",
        });
      });
    },
    stop: async () => {
      myPlatformClient.disconnect();
    },
  },
};
```

## Full Example

See [examples/echo-channel/](./examples/echo-channel/) for a complete, tested channel plugin. The echo channel:

1. Accepts a `token` in config
2. Provides a minimal `config.resolve` and `outbound.send`
3. Has unit tests that verify the channel logic without a real Gateway

## Common Channel Capabilities

```typescript
type ChannelCapabilities = {
  inbound: boolean;       // receive messages
  outbound: boolean;      // send messages
  groups: boolean;        // group chat
  media: boolean;         // images/files
  reactions: boolean;     // emoji reactions
  threads: boolean;       // threaded replies
  streaming: boolean;     // streaming text delivery
  typing: boolean;        // typing indicators
  // … more
};
```

## See also

- [Full example: echo-channel](./examples/echo-channel/)
- [Plugin guide](./05-plugin.md) — packaging your channel as a plugin
- [Gateway guide](./02-gateway.md) — how channels integrate with the Gateway

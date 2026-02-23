# 04 — Agent

The **Agent Runtime** wraps `pi-agent-core` and provides session management, tool execution, and model routing. You interact with it through configuration and by writing **agent tools**.

## Quick configuration

```json5
// ~/.openclaw/openclaw.json
{
  agents: {
    defaults: {
      // Required: where the agent works
      workspace: "~/.openclaw/workspace",

      // Model (provider/model-id)
      model: {
        primary: "anthropic/claude-sonnet-4-6",
        fallbacks: ["openai/gpt-4o"]
      },

      // Session reset schedule
      session: {
        reset: { mode: "daily", atHour: 4 }
      }
    }
  }
}
```

## Multi-agent routing

Run separate agents for different contexts:

```json5
{
  agents: {
    list: [
      { id: "home", default: true, workspace: "~/.openclaw/workspace-home" },
      { id: "work",               workspace: "~/.openclaw/workspace-work"  }
    ]
  },
  bindings: [
    { agentId: "home", match: { channel: "whatsapp", accountId: "personal" } },
    { agentId: "work", match: { channel: "telegram" } }
  ]
}
```

## Workspace bootstrap files

The agent reads these files from `agents.defaults.workspace` at session start:

| File | Purpose |
|------|---------|
| `AGENTS.md` | Operating instructions and memory |
| `SOUL.md` | Persona, tone, boundaries |
| `TOOLS.md` | Notes on tool conventions |
| `IDENTITY.md` | Agent name and emoji |
| `USER.md` | User profile |
| `BOOTSTRAP.md` | One-time first-run ritual (deleted after) |

Edit these to customize agent behavior without changing code.

## Writing an Agent Tool

A tool is a function the agent can call. Define it with a JSON Schema for parameters and an `execute` function:

```typescript
import { Type } from "@sinclair/typebox";
import type { OpenClawPluginApi } from "openclaw/plugin-sdk";

export function createHelloTool(_api: OpenClawPluginApi) {
  return {
    name: "hello_world",
    description: "Greets a person by name.",
    parameters: Type.Object({
      name: Type.String({ description: "Name of the person to greet." }),
    }),

    async execute(_toolCallId: string, params: { name: string }) {
      return {
        content: [{ type: "text", text: `Hello, ${params.name}!` }],
      };
    },
  };
}
```

Register it in a plugin:

```typescript
// index.ts
import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
import { createHelloTool } from "./src/hello-tool.js";

export default function register(api: OpenClawPluginApi) {
  api.registerTool(createHelloTool(api));
}
```

## Optional tools (opt-in)

Tools that have side effects or require extra credentials should be `optional`:

```typescript
api.registerTool(createHelloTool(api), { optional: true });
```

Enable them per-agent in config:

```json5
{
  agents: {
    list: [
      {
        id: "main",
        tools: {
          allow: [
            "hello_world",     // enable a specific tool by name
            "my-plugin",       // enable all tools from a plugin by plugin id
            "group:plugins"    // enable all plugin tools
          ]
        }
      }
    ]
  }
}
```

## Tool context

Each tool receives a `context` object when invoked (via the tool factory pattern):

```typescript
import type {
  OpenClawPluginApi,
  OpenClawPluginToolFactory,
  OpenClawPluginToolContext,
} from "openclaw/plugin-sdk";

const myToolFactory: OpenClawPluginToolFactory = (ctx: OpenClawPluginToolContext) => {
  // ctx.workspaceDir — agent workspace path
  // ctx.agentId      — which agent is running
  // ctx.sessionKey   — current session key
  // ctx.sandboxed    — is this running in a Docker sandbox?

  if (ctx.sandboxed) {
    return null; // disable this tool inside sandboxes
  }

  return {
    name: "my_tool",
    description: "Context-aware tool",
    parameters: { type: "object", properties: {}, required: [] },
    async execute(_id, _params) {
      return { content: [{ type: "text", text: `workspace: ${ctx.workspaceDir}` }] };
    },
  };
};

export default function register(api: OpenClawPluginApi) {
  api.registerTool(myToolFactory);
}
```

## Sending messages to the agent (CLI)

```bash
# One-shot
openclaw agent --message "Summarize today's logs"

# Interactive session on a specific session key
openclaw agent --session-key "agent:main:telegram:dm:123"
```

## Models

```bash
# List available models
openclaw models list

# Switch model in chat
/model anthropic/claude-sonnet-4-6
```

## See also

- [Full example: hello-tool](./examples/hello-tool/) — minimal tool plugin
- [Full example: full-plugin](./examples/full-plugin/) — tool + hook + service
- [Plugin guide](./05-plugin.md) — packaging tools as a plugin

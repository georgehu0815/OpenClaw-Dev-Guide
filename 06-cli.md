# 06 — CLI

The `openclaw` CLI is built with [Commander.js](https://github.com/tj/commander.js). Plugins can add new top-level commands or sub-commands.

## Built-in commands

```bash
openclaw gateway            # Start the Gateway
openclaw agent              # Send a message to the agent
openclaw channels login     # Authenticate a channel
openclaw channels list      # List channel status
openclaw config get <key>   # Read a config value
openclaw config set <key> <value>  # Write a config value
openclaw models list        # List available models
openclaw plugins list       # List installed plugins
openclaw plugins install <pkg>     # Install a plugin
openclaw plugins uninstall <pkg>   # Uninstall a plugin
openclaw doctor             # Diagnose config and channel issues
openclaw logs               # Tail Gateway logs
openclaw status             # Show Gateway and agent status
openclaw onboard            # Interactive setup wizard
```

## Adding a CLI command in a plugin

Plugins register CLI commands via `api.registerCli`. The registrar receives a Commander `program` and adds sub-commands to it:

```typescript
import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
import type { Command } from "commander";

export default function register(api: OpenClawPluginApi) {
  api.registerCli(
    (program: Command) => {
      program
        .command("my-plugin")
        .description("My plugin commands")
        .addCommand(
          new Command("hello")
            .description("Print a greeting")
            .argument("<name>", "Name to greet")
            .action((name: string) => {
              console.log(`Hello, ${name}!`);
            }),
        );
    },
    { commands: ["my-plugin"] },
  );
}
```

After installing, this becomes:

```bash
openclaw my-plugin hello World
# → Hello, World!
```

## Interactive prompts with @clack/prompts

For richer interactions, use `@clack/prompts`:

```typescript
import * as p from "@clack/prompts";
import type { Command } from "commander";

function registerSetupCommand(program: Command) {
  program
    .command("my-plugin")
    .command("setup")
    .description("Interactive setup for my plugin")
    .action(async () => {
      p.intro("My Plugin Setup");

      const apiKey = await p.text({
        message: "Enter your API key:",
        validate: (v) => (!v ? "API key is required" : undefined),
      });

      if (p.isCancel(apiKey)) {
        p.cancel("Setup cancelled.");
        process.exit(0);
      }

      // Save the key
      // …

      p.outro("Setup complete!");
    });
}
```

## Reading Gateway state from CLI commands

CLI commands that need Gateway data can call RPC:

```typescript
import { GatewayClient } from "openclaw";

async function getHealth() {
  const client = new GatewayClient({ url: "ws://127.0.0.1:18789" });
  client.start();
  const health = await client.request("health", {});
  client.close();
  return health;
}
```

Or use the standard `openclaw gateway call` sub-command approach:

```bash
# Equivalent to calling the RPC method from a script
openclaw gateway call health
```

## Sub-command patterns

```typescript
// Multi-level sub-commands
program
  .command("my-plugin")
  .description("My plugin")
  .addCommand(
    new Command("start").description("Start the service").action(() => { /* … */ })
  )
  .addCommand(
    new Command("stop").description("Stop the service").action(() => { /* … */ })
  )
  .addCommand(
    new Command("status").description("Show service status").action(() => { /* … */ })
  );
```

## Testing CLI commands

Commander commands are plain functions — test them by invoking the action handler directly:

```typescript
import { describe, it, expect, vi } from "vitest";

describe("my-plugin hello", () => {
  it("prints greeting", () => {
    const spy = vi.spyOn(console, "log").mockImplementation(() => {});
    // call the action handler directly
    helloAction("World");
    expect(spy).toHaveBeenCalledWith("Hello, World!");
    spy.mockRestore();
  });
});
```

## See also

- [Full example: full-plugin](./examples/full-plugin/) — complete plugin including CLI command
- [Plugin guide](./05-plugin.md)

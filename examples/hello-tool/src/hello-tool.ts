/**
 * hello-tool — minimal agent tool example
 *
 * A tool called `hello_world` that takes a `name` parameter and returns a greeting.
 * The tool itself has no openclaw dependency — only the registration in index.ts does.
 */
import { Type, type Static } from "@sinclair/typebox";

// ─── Parameter schema ────────────────────────────────────────────────────────

export const HelloToolParams = Type.Object({
  name: Type.String({ description: "Name of the person to greet." }),
});

export type HelloParams = Static<typeof HelloToolParams>;

// ─── Tool result ─────────────────────────────────────────────────────────────

export type HelloToolDetails = { greeting: string };

// ─── Tool implementation ─────────────────────────────────────────────────────

/**
 * Build and return the hello_world tool object.
 *
 * The returned object is compatible with `AnyAgentTool` from openclaw/plugin-sdk.
 * Register it with `api.registerTool(createHelloTool())` in index.ts.
 */
export function createHelloTool() {
  return {
    name: "hello_world",
    label: "Hello World",
    description: "Greets a person by name. Returns a friendly greeting message.",
    parameters: HelloToolParams,

    async execute(
      _toolCallId: string,
      params: HelloParams,
    ): Promise<{ content: Array<{ type: "text"; text: string }>; details: HelloToolDetails }> {
      if (!params.name || params.name.trim() === "") {
        throw new Error("name must be a non-empty string");
      }

      const greeting = `Hello, ${params.name.trim()}!`;

      return {
        content: [{ type: "text", text: greeting }],
        details: { greeting },
      };
    },
  };
}

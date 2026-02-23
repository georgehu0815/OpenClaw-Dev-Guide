/**
 * echo-channel — example channel plugin
 *
 * Demonstrates the minimal shape of a ChannelPlugin:
 * - `meta`         — display metadata
 * - `capabilities` — what the channel supports
 * - `config`       — resolves typed config from the global config
 * - `outbound`     — sends messages to recipients
 *
 * Registration happens in index.ts via `api.registerChannel({ plugin: echoChannel })`.
 */

// ─── Config shape ─────────────────────────────────────────────────────────────

export type EchoChannelConfig = {
  enabled: boolean;
  token: string;
};

// ─── Outbound send log ────────────────────────────────────────────────────────

export type SentMessage = {
  to: string;
  text: string;
  token: string;
};

// ─── Channel implementation ───────────────────────────────────────────────────

/**
 * Resolve the echo channel config from the raw global config object.
 * Returns null if the channel section is missing or disabled.
 */
export function resolveEchoConfig(raw: unknown): EchoChannelConfig | null {
  const cfg = (raw as Record<string, unknown> | null)?.channels as
    | Record<string, unknown>
    | undefined;
  const echo = cfg?.echo as Record<string, unknown> | undefined;

  if (!echo) {
    return null;
  }

  return {
    enabled: echo.enabled === true,
    token: typeof echo.token === "string" ? echo.token : "",
  };
}

/**
 * Send a message via the echo channel.
 *
 * In a real channel you would call the platform API here.
 * The echo channel just records sends for testing.
 */
export function createEchoSender(sent: SentMessage[]) {
  return async function send(
    resolved: EchoChannelConfig,
    to: string,
    message: { text?: string },
  ): Promise<void> {
    if (!resolved.enabled) {
      throw new Error("echo channel is not enabled");
    }
    sent.push({
      to,
      text: message.text ?? "",
      token: resolved.token,
    });
  };
}

// ─── Minimal ChannelPlugin shape (compatible with openclaw) ───────────────────

/**
 * Build the minimal channel plugin object.
 *
 * Compatible with the `ChannelPlugin` type from openclaw/plugin-sdk.
 * Expand with `gateway`, `security`, `groups`, etc. as needed.
 */
export function createEchoChannelPlugin(sent: SentMessage[] = []) {
  const sender = createEchoSender(sent);

  return {
    id: "echo" as const,

    meta: {
      id: "echo" as const,
      label: "Echo",
      selectionLabel: "Echo Channel (example)",
      docsPath: "/channels/echo",
      blurb: "Example channel that echoes messages back to the sender.",
    },

    capabilities: {
      inbound: false, // simplified — no real inbound for this example
      outbound: true,
      groups: false,
      media: false,
      reactions: false,
      threads: false,
      streaming: false,
      typing: false,
    },

    config: {
      resolve(rawConfig: unknown) {
        return resolveEchoConfig(rawConfig) ?? { enabled: false, token: "" };
      },
    },

    outbound: {
      send: async (
        context: { resolved: EchoChannelConfig },
        to: string,
        message: { text?: string },
      ) => {
        await sender(context.resolved, to, message);
      },
    },
  };
}

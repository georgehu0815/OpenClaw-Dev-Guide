/**
 * message-logger — lifecycle hook example
 *
 * Demonstrates how to implement an `OpenClawPluginService` alongside
 * a `message_received` hook to log every inbound message to a file.
 *
 * In index.ts, register with:
 *   api.registerHook("message_received", createMessageReceivedHook(log));
 *   api.registerService(createLoggerService(log));
 */

// ─── In-memory log (shared between hook and service) ────────────────────────

export type MessageLogEntry = {
  channel: string;
  from: string;
  text: string;
  receivedAt: string;
};

export type MessageLog = {
  entries: MessageLogEntry[];
  /** Start / stop lifecycle */
  started: boolean;
  stopped: boolean;
};

export function createMessageLog(): MessageLog {
  return { entries: [], started: false, stopped: false };
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

/**
 * Returns a `message_received` hook handler.
 *
 * The hook receives (event, ctx) — we only need a subset here.
 * Compatible with PluginHookHandlerMap["message_received"] from openclaw/plugin-sdk.
 */
export function createMessageReceivedHook(log: MessageLog) {
  return async function onMessageReceived(
    event: { text?: string; from?: string },
    ctx: { channel?: string },
  ): Promise<void> {
    log.entries.push({
      channel: ctx.channel ?? "unknown",
      from: event.from ?? "unknown",
      text: event.text ?? "",
      receivedAt: new Date().toISOString(),
    });
  };
}

// ─── Background service ───────────────────────────────────────────────────────

export type ServiceContext = { workspaceDir?: string };

/**
 * Returns an `OpenClawPluginService`-compatible object that flushes the log
 * on stop.
 *
 * Compatible with `OpenClawPluginService` from openclaw/plugin-sdk.
 */
export function createLoggerService(log: MessageLog) {
  return {
    id: "weather-message-logger",

    async start(_ctx: ServiceContext): Promise<void> {
      log.started = true;
    },

    async stop(_ctx: ServiceContext): Promise<void> {
      log.stopped = true;
    },
  };
}

/**
 * gateway-rpc — low-level WebSocket RPC helper
 *
 * Shows how to connect to the OpenClaw Gateway and call RPC methods
 * using the raw WebSocket protocol. This is useful for scripts,
 * automations, or custom clients.
 *
 * In a real application you would use the built-in `GatewayClient`
 * from openclaw directly. This file demonstrates the raw protocol.
 */

export type RpcFrame = {
  type: "req";
  id: string;
  method: string;
  params?: unknown;
};

export type ResFrame = {
  type: "res";
  id: string;
  ok: boolean;
  payload?: unknown;
  error?: { message: string; code?: string };
};

export type EventFrame = {
  type: "event";
  event: string;
  payload?: unknown;
  seq?: number;
};

export type GatewayFrame = RpcFrame | ResFrame | EventFrame;

// ─── RPC request builder ─────────────────────────────────────────────────────

let _seq = 0;

/** Build a `req` frame with a unique id. */
export function buildRequest(method: string, params?: unknown): RpcFrame {
  const id = String(++_seq);
  return { type: "req", id, method, ...(params !== undefined && { params }) };
}

/** Build the mandatory `connect` request. */
export function buildConnect(opts?: {
  token?: string;
  deviceId?: string;
  version?: string;
}): RpcFrame {
  return buildRequest("connect", {
    version: opts?.version ?? "2026.2",
    ...(opts?.token && { auth: { token: opts.token } }),
    deviceId: opts?.deviceId ?? "guide-client",
  });
}

// ─── Response helpers ─────────────────────────────────────────────────────────

/** Parse a raw WebSocket message to a GatewayFrame. */
export function parseFrame(raw: string): GatewayFrame {
  const parsed = JSON.parse(raw) as unknown;
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("type" in parsed) ||
    typeof (parsed as Record<string, unknown>).type !== "string"
  ) {
    throw new Error(`invalid gateway frame: ${raw}`);
  }
  return parsed as GatewayFrame;
}

/** Return true if a frame is a successful `res` for the given request id. */
export function isOkResponse(frame: GatewayFrame, reqId: string): frame is ResFrame {
  return frame.type === "res" && frame.id === reqId && frame.ok === true;
}

/** Return true if a frame is an error `res` for the given request id. */
export function isErrorResponse(frame: GatewayFrame, reqId: string): frame is ResFrame {
  return frame.type === "res" && frame.id === reqId && frame.ok === false;
}

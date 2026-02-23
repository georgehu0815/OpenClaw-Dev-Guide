import { describe, expect, it } from "vitest";
import {
  buildConnect,
  buildRequest,
  isErrorResponse,
  isOkResponse,
  parseFrame,
} from "./gateway-rpc.js";

describe("buildRequest", () => {
  it("returns a req frame with the correct method", () => {
    const frame = buildRequest("health", {});
    expect(frame.type).toBe("req");
    expect(frame.method).toBe("health");
    expect(typeof frame.id).toBe("string");
  });

  it("assigns a unique id each call", () => {
    const a = buildRequest("health");
    const b = buildRequest("status");
    expect(a.id).not.toBe(b.id);
  });

  it("omits params key when not provided", () => {
    const frame = buildRequest("health");
    expect("params" in frame).toBe(false);
  });
});

describe("buildConnect", () => {
  it("builds a connect request with defaults", () => {
    const frame = buildConnect();
    expect(frame.type).toBe("req");
    expect(frame.method).toBe("connect");

    const params = frame.params as Record<string, unknown>;
    expect(params.version).toBe("2026.2");
    expect(params.deviceId).toBe("guide-client");
  });

  it("includes auth token when provided", () => {
    const frame = buildConnect({ token: "secret" });
    const params = frame.params as Record<string, unknown>;
    expect(params.auth).toEqual({ token: "secret" });
  });

  it("omits auth when no token", () => {
    const frame = buildConnect({});
    const params = frame.params as Record<string, unknown>;
    expect(params.auth).toBeUndefined();
  });
});

describe("parseFrame", () => {
  it("parses a res frame", () => {
    const raw = JSON.stringify({ type: "res", id: "1", ok: true, payload: { ts: 123 } });
    const frame = parseFrame(raw);
    expect(frame.type).toBe("res");
    expect((frame as { id: string }).id).toBe("1");
  });

  it("parses an event frame", () => {
    const raw = JSON.stringify({ type: "event", event: "tick", payload: {} });
    const frame = parseFrame(raw);
    expect(frame.type).toBe("event");
    expect((frame as { event: string }).event).toBe("tick");
  });

  it("throws on invalid JSON", () => {
    expect(() => parseFrame("{bad")).toThrow();
  });

  it("throws when type is missing", () => {
    expect(() => parseFrame(JSON.stringify({ id: "1", ok: true }))).toThrow(
      "invalid gateway frame",
    );
  });
});

describe("isOkResponse / isErrorResponse", () => {
  it("identifies a matching ok response", () => {
    const frame = parseFrame(JSON.stringify({ type: "res", id: "5", ok: true }));
    expect(isOkResponse(frame, "5")).toBe(true);
    expect(isErrorResponse(frame, "5")).toBe(false);
  });

  it("identifies a matching error response", () => {
    const frame = parseFrame(
      JSON.stringify({ type: "res", id: "6", ok: false, error: { message: "oops" } }),
    );
    expect(isOkResponse(frame, "6")).toBe(false);
    expect(isErrorResponse(frame, "6")).toBe(true);
  });

  it("does not match on wrong id", () => {
    const frame = parseFrame(JSON.stringify({ type: "res", id: "7", ok: true }));
    expect(isOkResponse(frame, "99")).toBe(false);
  });

  it("does not match on event frames", () => {
    const frame = parseFrame(JSON.stringify({ type: "event", event: "tick" }));
    expect(isOkResponse(frame, "1")).toBe(false);
  });
});

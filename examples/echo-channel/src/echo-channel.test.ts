import { describe, expect, it } from "vitest";
import { createEchoChannelPlugin, createEchoSender, resolveEchoConfig } from "./echo-channel.js";
import type { SentMessage } from "./echo-channel.js";

// ─── resolveEchoConfig ────────────────────────────────────────────────────────

describe("resolveEchoConfig", () => {
  it("returns null when config is missing", () => {
    expect(resolveEchoConfig(null)).toBeNull();
    expect(resolveEchoConfig({})).toBeNull();
    expect(resolveEchoConfig({ channels: {} })).toBeNull();
  });

  it("returns null when echo section missing", () => {
    expect(resolveEchoConfig({ channels: { telegram: {} } })).toBeNull();
  });

  it("resolves enabled and token", () => {
    const cfg = resolveEchoConfig({
      channels: { echo: { enabled: true, token: "abc123" } },
    });
    expect(cfg).toEqual({ enabled: true, token: "abc123" });
  });

  it("defaults token to empty string", () => {
    const cfg = resolveEchoConfig({ channels: { echo: { enabled: true } } });
    expect(cfg?.token).toBe("");
  });

  it("treats non-true enabled as false", () => {
    const cfg = resolveEchoConfig({ channels: { echo: { enabled: "yes" } } });
    expect(cfg?.enabled).toBe(false);
  });
});

// ─── createEchoSender ─────────────────────────────────────────────────────────

describe("createEchoSender", () => {
  it("records a sent message", async () => {
    const sent: SentMessage[] = [];
    const send = createEchoSender(sent);

    await send({ enabled: true, token: "tok" }, "user:123", { text: "hi" });

    expect(sent).toHaveLength(1);
    expect(sent[0]).toEqual({ to: "user:123", text: "hi", token: "tok" });
  });

  it("throws when channel is disabled", async () => {
    const sent: SentMessage[] = [];
    const send = createEchoSender(sent);

    await expect(send({ enabled: false, token: "" }, "user:1", { text: "x" })).rejects.toThrow(
      "echo channel is not enabled",
    );
    expect(sent).toHaveLength(0);
  });

  it("defaults text to empty string when not provided", async () => {
    const sent: SentMessage[] = [];
    const send = createEchoSender(sent);

    await send({ enabled: true, token: "t" }, "user:2", {});

    expect(sent[0]?.text).toBe("");
  });
});

// ─── createEchoChannelPlugin ─────────────────────────────────────────────────

describe("createEchoChannelPlugin", () => {
  it("has expected shape", () => {
    const plugin = createEchoChannelPlugin();

    expect(plugin.id).toBe("echo");
    expect(plugin.meta.label).toBe("Echo");
    expect(plugin.capabilities.outbound).toBe(true);
    expect(plugin.capabilities.inbound).toBe(false);
    expect(typeof plugin.config.resolve).toBe("function");
    expect(typeof plugin.outbound.send).toBe("function");
  });

  it("config.resolve returns disabled config for empty input", () => {
    const plugin = createEchoChannelPlugin();
    const cfg = plugin.config.resolve({});
    expect(cfg.enabled).toBe(false);
  });

  it("config.resolve picks up channel config", () => {
    const plugin = createEchoChannelPlugin();
    const cfg = plugin.config.resolve({
      channels: { echo: { enabled: true, token: "x" } },
    });
    expect(cfg.enabled).toBe(true);
    expect(cfg.token).toBe("x");
  });

  it("outbound.send records the message", async () => {
    const sent: SentMessage[] = [];
    const plugin = createEchoChannelPlugin(sent);

    await plugin.outbound.send(
      { resolved: { enabled: true, token: "tok" } },
      "user:alice",
      { text: "hello" },
    );

    expect(sent).toHaveLength(1);
    expect(sent[0]?.to).toBe("user:alice");
    expect(sent[0]?.text).toBe("hello");
  });
});

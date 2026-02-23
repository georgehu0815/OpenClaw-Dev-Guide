import { describe, expect, it, vi } from "vitest";
import type { WeatherFetcher, WeatherReport } from "./weather-tool.js";
import { createWeatherTool } from "./weather-tool.js";
import {
  createLoggerService,
  createMessageLog,
  createMessageReceivedHook,
} from "./message-logger.js";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeMockFetcher(override?: Partial<WeatherReport>): WeatherFetcher {
  return vi.fn(async (city, units) => ({
    city,
    temperature: 22,
    units,
    description: "clear sky",
    fetchedAt: "2026-02-22T10:00:00Z",
    ...override,
  }));
}

// ─── Weather tool ─────────────────────────────────────────────────────────────

describe("get_weather tool", () => {
  it("returns a weather report for the given city", async () => {
    const fetcher = makeMockFetcher({ city: "Paris", temperature: 18 });
    const tool = createWeatherTool({}, fetcher);

    const result = await tool.execute("call-1", { city: "Paris", units: "metric" });

    expect(fetcher).toHaveBeenCalledWith("Paris", "metric");
    expect(result.content[0]?.text).toContain("Paris");
    expect(result.content[0]?.text).toContain("18°C");
    expect(result.details.city).toBe("Paris");
  });

  it("falls back to defaultCity when city param is omitted", async () => {
    const fetcher = makeMockFetcher();
    const tool = createWeatherTool({ defaultCity: "Tokyo" }, fetcher);

    await tool.execute("call-2", {});

    expect(fetcher).toHaveBeenCalledWith("Tokyo", "metric");
  });

  it("uses defaultCity 'London' when config provides no default", async () => {
    const fetcher = makeMockFetcher();
    const tool = createWeatherTool({}, fetcher);

    await tool.execute("call-3", {});

    expect(fetcher).toHaveBeenCalledWith("London", "metric");
  });

  it("respects imperial units", async () => {
    const fetcher = makeMockFetcher({ temperature: 72 });
    const tool = createWeatherTool({}, fetcher);

    const result = await tool.execute("call-4", { city: "Miami", units: "imperial" });

    expect(result.content[0]?.text).toContain("72°F");
  });

  it("exposes expected metadata", () => {
    const tool = createWeatherTool({});
    expect(tool.name).toBe("get_weather");
    expect(tool.label).toBe("Get Weather");
    expect(tool.parameters).toBeDefined();
  });

  it("propagates fetcher errors", async () => {
    const fetcher = vi.fn<WeatherFetcher>().mockRejectedValue(new Error("API unavailable"));
    const tool = createWeatherTool({}, fetcher);

    await expect(tool.execute("call-5", { city: "X" })).rejects.toThrow("API unavailable");
  });
});

// ─── Message logger hook ──────────────────────────────────────────────────────

describe("message_received hook", () => {
  it("records incoming messages", async () => {
    const log = createMessageLog();
    const hook = createMessageReceivedHook(log);

    await hook({ text: "Hello", from: "user:alice" }, { channel: "telegram" });
    await hook({ text: "World", from: "user:bob" }, { channel: "whatsapp" });

    expect(log.entries).toHaveLength(2);
    expect(log.entries[0]).toMatchObject({
      channel: "telegram",
      from: "user:alice",
      text: "Hello",
    });
    expect(log.entries[1]).toMatchObject({
      channel: "whatsapp",
      from: "user:bob",
      text: "World",
    });
  });

  it("defaults missing fields to 'unknown'", async () => {
    const log = createMessageLog();
    const hook = createMessageReceivedHook(log);

    await hook({}, {});

    expect(log.entries[0]).toMatchObject({ channel: "unknown", from: "unknown", text: "" });
  });

  it("records receivedAt as ISO string", async () => {
    const log = createMessageLog();
    const hook = createMessageReceivedHook(log);

    await hook({ text: "hi" }, {});

    expect(log.entries[0]?.receivedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});

// ─── Logger service ───────────────────────────────────────────────────────────

describe("logger service", () => {
  it("sets started on start()", async () => {
    const log = createMessageLog();
    const service = createLoggerService(log);

    expect(log.started).toBe(false);
    await service.start({});
    expect(log.started).toBe(true);
  });

  it("sets stopped on stop()", async () => {
    const log = createMessageLog();
    const service = createLoggerService(log);

    await service.start({});
    expect(log.stopped).toBe(false);

    await service.stop({});
    expect(log.stopped).toBe(true);
  });

  it("has the expected service id", () => {
    const service = createLoggerService(createMessageLog());
    expect(service.id).toBe("weather-message-logger");
  });
});

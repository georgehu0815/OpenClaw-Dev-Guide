/**
 * weather-tool — agent tool that returns a weather report
 *
 * Demonstrates:
 * - TypeBox parameter schema
 * - Tool factory pattern (receives plugin config)
 * - Proper tool result shape
 */
import { Type, type Static } from "@sinclair/typebox";

// ─── Config ───────────────────────────────────────────────────────────────────

export type WeatherPluginConfig = {
  apiKey?: string;
  defaultCity?: string;
};

// ─── Parameters ───────────────────────────────────────────────────────────────

export const GetWeatherParams = Type.Object({
  city: Type.Optional(
    Type.String({ description: "City name. Defaults to the plugin's defaultCity setting." }),
  ),
  units: Type.Optional(
    Type.Union([Type.Literal("metric"), Type.Literal("imperial")], {
      description: "Temperature units: metric (°C) or imperial (°F). Defaults to metric.",
    }),
  ),
});

export type WeatherParams = Static<typeof GetWeatherParams>;

// ─── Result ───────────────────────────────────────────────────────────────────

export type WeatherReport = {
  city: string;
  temperature: number;
  units: "metric" | "imperial";
  description: string;
  fetchedAt: string;
};

// ─── Fetch function (injectable for testing) ─────────────────────────────────

export type WeatherFetcher = (city: string, units: "metric" | "imperial") => Promise<WeatherReport>;

/** Default fetcher — calls a real weather API. Replace in tests with a mock. */
export async function defaultWeatherFetcher(
  city: string,
  units: "metric" | "imperial",
): Promise<WeatherReport> {
  // In a real plugin you would call e.g. api.openweathermap.org here.
  throw new Error(
    `defaultWeatherFetcher: no API key — replace with a real implementation. city=${city} units=${units}`,
  );
}

// ─── Tool factory ─────────────────────────────────────────────────────────────

export function createWeatherTool(config: WeatherPluginConfig, fetch = defaultWeatherFetcher) {
  const defaultCity = config.defaultCity ?? "London";

  return {
    name: "get_weather",
    label: "Get Weather",
    description: `Get the current weather for a city. Default city: ${defaultCity}.`,
    parameters: GetWeatherParams,

    async execute(
      _toolCallId: string,
      params: WeatherParams,
    ): Promise<{ content: Array<{ type: "text"; text: string }>; details: WeatherReport }> {
      const city = params.city?.trim() || defaultCity;
      const units = params.units ?? "metric";
      const unitLabel = units === "metric" ? "°C" : "°F";

      const report = await fetch(city, units);

      const text =
        `Weather in ${report.city}: ${report.temperature}${unitLabel}, ` +
        `${report.description}. (${report.fetchedAt})`;

      return {
        content: [{ type: "text", text }],
        details: report,
      };
    },
  };
}

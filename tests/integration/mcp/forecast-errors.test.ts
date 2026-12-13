import { expect, test } from "vitest";
import { callTool, forecast, json, mockFetch, session, useMcpTestEnv } from "./helpers";

useMcpTestEnv();

test.each([
  [
    "400",
    () => json({ data: { error: "windMin must be less than windMax" } }, { status: 400 }),
    "Invalid forecast request: windMin must be less than windMax",
  ],
  [
    "429",
    () =>
      json(
        { data: { error: "Too many requests" } },
        { status: 429, headers: { "retry-after": "17" } },
      ),
    "Retry after 17 seconds",
  ],
  [
    "502",
    () => json({ data: { error: "Open-Meteo is down" } }, { status: 502 }),
    "Forecast unavailable",
  ],
  ["HTML", () => new Response("<html></html>", { status: 200 }), "Forecast unavailable"],
  ["malformed", () => json(forecast([{ ...session, hourly: undefined }])), "Forecast unavailable"],
  ["invalid date", () => json(forecast([{ ...session, start: "x" }])), "Forecast unavailable"],
  ["network", () => Promise.reject(new TypeError("fetch failed")), "Forecast unavailable"],
])("maps a %s API failure to a tool error", async (_label, response, message) => {
  mockFetch(response);
  const result = await callTool("get_forecast", { locations: ["herzliya"] });
  expect(result.isError).toBe(true);
  expect(result.content[0]!.text).toContain(message);
  expect(result.structuredContent).toBeUndefined();
});

test.each([
  [{ windMin: 40 }, "windMin must be less than windMax"],
  [{ waveEnabled: true, waveHeightMin: 3 }, "waveHeightMin must be less than waveHeightMax"],
])("get_forecast rejects %o with the API parser's message", async (filters, message) => {
  const fetch = mockFetch(() => json(forecast([])));
  const result = await callTool("get_forecast", { locations: ["herzliya"], ...filters });
  expect(result.isError).toBe(true);
  expect(result.content[0]!.text).toBe(`Invalid forecast request: ${message}`);
  expect(fetch).not.toHaveBeenCalled();
});

test.each(["get_forecast", "get_calendar_subscription"])(
  "%s rejects unknown filter names instead of ignoring them",
  async (tool) => {
    const fetch = mockFetch(() => json(forecast([])));
    const result = await callTool(tool, { locations: ["herzliya"], windmin: 25 });
    expect(result.isError).toBe(true);
    expect(result.content[0]!.text).toContain("windmin");
    expect(fetch).not.toHaveBeenCalled();
  },
);

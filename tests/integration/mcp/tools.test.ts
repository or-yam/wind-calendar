import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { mcpHandler } from "../../../server/mcp/server";

type ToolResult = {
  isError?: boolean;
  content: { type: string; text: string }[];
  structuredContent?: Record<string, any>;
};

async function callTool(name: string, args: Record<string, unknown>): Promise<ToolResult> {
  const response = await mcpHandler(
    new Request("http://localhost:5173/mcp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: args },
      }),
    }),
  );
  const body = await response.text();
  const data = body.split("\n").find((line) => line.startsWith("data: "));
  const message = JSON.parse(data ? data.slice(6) : body);
  expect(message.error).toBeUndefined();
  return message.result;
}

const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), { headers: { "content-type": "application/json" }, ...init });

const hour = (time: string) => ({
  time,
  windSpeed: 19,
  windGusts: 24,
  windDirection: "W",
  windDirectionDeg: 270,
  waveHeight: null,
  wavePeriod: null,
  waveDirection: null,
  swellHeight: null,
  swellPeriod: null,
});

const forecast = (sessions: unknown[]) => ({
  meta: {
    location: "herzliya",
    locations: ["herzliya"],
    model: "om_icon",
    dataSource: "openmeteo",
    dataSources: { herzliya: "openmeteo" },
    generatedAt: "2026-10-23T06:00:00.000Z",
  },
  sessions,
});

const session = {
  location: { id: "herzliya", label: "Herzliya" },
  start: "2026-10-24T22:00:00.000Z",
  end: "2026-10-24T23:00:00.000Z",
  matchType: "wind",
  wind: { min: 19, max: 19, gustMax: 24, direction: "W" },
  wave: { avgHeight: 0, avgPeriod: 0, direction: "" },
  swell: { avgHeight: 0, avgPeriod: 0 },
  hourly: [hour("2026-10-24T22:00:00.000Z"), hour("2026-10-24T23:00:00.000Z")],
};

function mockFetch(response: () => Response | Promise<Response>) {
  return vi.spyOn(globalThis, "fetch").mockImplementation(async () => response());
}

beforeEach(() => {
  vi.stubEnv("WIND_CALENDAR_API_BASE", "");
  vi.stubEnv("VERCEL_ENV", "");
  vi.stubEnv("VERCEL_URL", "");
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

test("an unknown spot is a tool error listing valid IDs, not a protocol error", async () => {
  const fetch = mockFetch(() => json(forecast([])));
  const result = await callTool("get_forecast", { locations: ["netanya"] });
  expect(result.isError).toBe(true);
  expect(result.content[0]!.text).toContain("Valid IDs: ashkelon");
  expect(fetch).not.toHaveBeenCalled();
});

test("returns the API forecast with local times and applicable notes", async () => {
  const fetch = mockFetch(() => json(forecast([session])));
  const result = await callTool("get_forecast", {
    locations: ["herzliya"],
    windMin: 18,
    waveEnabled: true,
  });

  expect(String(fetch.mock.calls[0]![0])).toBe(
    "http://localhost:5173/api/forecast?locations=herzliya&windMin=18&waveEnabled=true",
  );
  expect(result.isError).toBeFalsy();
  const [first] = result.structuredContent!.sessions;
  expect(first).toMatchObject({
    startLocal: "2026-10-25T01:00+03:00",
    endLocal: "2026-10-25T01:00+02:00",
    weekdayLocal: "Sunday",
  });
  expect(first.hourly.map((h: { timeLocal: string }) => h.timeLocal)).toEqual([
    "2026-10-25T01:00+03:00",
    "2026-10-25T01:00+02:00",
  ]);
  const notes = result.structuredContent!.notes.join("\n");
  expect(notes).toContain("meets the wind range or the selected wave thresholds");
  expect(notes).toContain("keep sessions whose matchType is both");
  expect(notes).toContain("CC BY 4.0");
  expect(notes).toContain("Open-Meteo data covers about 7 days ahead.");
  expect(notes).not.toContain("Windguru data covers");
  expect(result.content[0]!.text).toContain("2026-10-25T01:00+03:00");
});

test("omits missing wave and swell data from the summary and flags it in notes", async () => {
  const withSwell = {
    ...session,
    swell: { avgHeight: 0.8, avgPeriod: 9 },
    hourly: session.hourly.map((h) => ({ ...h, swellHeight: 0.8, swellPeriod: 9 })),
  };
  mockFetch(() => json(forecast([session, withSwell])));
  const result = await callTool("get_forecast", { locations: ["herzliya"] });
  const [missingLine, swellLine] = result.content[0]!.text.split("\n").slice(1, 3);

  expect(missingLine).toMatch(/gusts 24 kn$/);
  expect(swellLine).toMatch(/gusts 24 kn; swell 0.8 m\/9 s$/);
  expect(result.structuredContent!.notes.join("\n")).toContain("can mean missing data");
});

test("the horizon note follows the provider that supplied the data", async () => {
  mockFetch(() =>
    json({
      ...forecast([]),
      meta: { ...forecast([]).meta, dataSources: { herzliya: "windguru" } },
    }),
  );
  const result = await callTool("get_forecast", { locations: ["herzliya"], model: "om_gfs" });
  const notes = result.structuredContent!.notes.join("\n");
  expect(notes).toContain("Windguru data covers 7–15 days ahead");
  expect(notes).not.toContain("Open-Meteo data covers");
});

test("an empty result explains the active filters", async () => {
  mockFetch(() => json(forecast([])));
  const result = await callTool("get_forecast", { locations: ["herzliya"], windMin: 25 });
  expect(result.structuredContent!.notes.join("\n")).toContain(
    "Active filters: wind 25–35 kn; sessions ≥ 1 h; model om_icon",
  );
});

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

test.each([
  [{ windMin: 40 }, "windMin must be less than windMax"],
  [
    { windEnabled: false, waveEnabled: true, waveHeightMin: 3 },
    "waveHeightMin must be less than waveHeightMax",
  ],
])("get_calendar_subscription rejects %o instead of linking a 400", async (filters, message) => {
  const result = await callTool("get_calendar_subscription", {
    locations: ["bat-galim"],
    ...filters,
  });
  expect(result.isError).toBe(true);
  expect(result.content[0]!.text).toBe(`Invalid calendar request: ${message}`);
  expect(result.structuredContent).toBeUndefined();
});

test("get_calendar_subscription returns a URL the API parser accepts", async () => {
  const result = await callTool("get_calendar_subscription", {
    locations: ["bat-galim", "sea-of-galilee"],
    windEnabled: false,
    waveEnabled: true,
    waveHeightMin: 1,
    waveHeightMax: 20,
  });
  expect(result.isError).toBeFalsy();
  expect(result.structuredContent!.httpsUrl).toContain(
    "locations=bat-galim&locations=sea-of-galilee",
  );
});

test("accepts numeric Windguru model IDs", async () => {
  const fetch = mockFetch(() => json(forecast([])));
  const result = await callTool("get_forecast", { locations: ["herzliya"], model: 117 });
  expect(result.isError).toBeFalsy();
  expect(String(fetch.mock.calls[0]![0])).toContain("model=117");
  expect(result.structuredContent!.notes.join("\n")).toContain("model 117");
});

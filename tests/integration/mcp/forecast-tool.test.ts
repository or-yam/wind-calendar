import { expect, test } from "vitest";
import { callTool, forecast, json, mockFetch, session, useMcpTestEnv } from "./helpers";

useMcpTestEnv();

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
  expect(result.structuredContent!.notes).toContain(
    "Some sessions have no wave and swell data. Their wave and swell aggregates of 0 mean missing data, not calm or flat conditions.",
  );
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

test("accepts numeric Windguru model IDs", async () => {
  const fetch = mockFetch(() => json(forecast([])));
  const result = await callTool("get_forecast", { locations: ["herzliya"], model: 117 });
  expect(result.isError).toBeFalsy();
  expect(String(fetch.mock.calls[0]![0])).toContain("model=117");
  expect(result.structuredContent!.notes.join("\n")).toContain("model 117");
});

import { describe, expect, it } from "vitest";
import { summarize } from "../../../server/mcp/tool-result";
import type { ForecastOutput } from "../../../server/mcp/forecast-output";

function output(wavePeriod: number): ForecastOutput {
  return {
    meta: {
      location: "herzliya",
      locations: ["herzliya"],
      model: "3",
      dataSource: "windguru",
      dataSources: { herzliya: "windguru" },
      generatedAt: "",
      timeZone: "Asia/Jerusalem",
    },
    notes: [],
    sessions: [
      {
        location: { id: "herzliya", label: "Herzliya" },
        start: "2026-12-04T11:00:00.000Z",
        end: "2026-12-04T12:00:00.000Z",
        startLocal: "2026-12-04T13:00+02:00",
        endLocal: "2026-12-04T14:00+02:00",
        weekdayLocal: "Friday",
        matchType: "wind",
        wind: { min: 19, max: 19, gustMax: 21, direction: "SW" },
        wave: { avgHeight: 1.68, avgPeriod: wavePeriod, direction: "W" },
        swell: { avgHeight: 0, avgPeriod: 0 },
        hourly: [
          {
            time: "2026-12-04T11:00:00.000Z",
            timeLocal: "2026-12-04T13:00+02:00",
            windSpeed: 19,
            windGusts: 21,
            windDirection: "SW",
            windDirectionDeg: 225,
            waveHeight: 1.68,
            wavePeriod: wavePeriod || null,
            waveDirection: "W",
            swellHeight: null,
            swellPeriod: null,
          },
        ],
      },
    ],
  };
}

describe("summarize", () => {
  it("omits a missing wave period instead of printing 0 s", () => {
    const line = summarize(output(0)).text;
    expect(line).toContain("waves 1.68 m");
    expect(line).not.toContain("1.68 m/");
    expect(line).not.toContain("0 s");
    expect(line).not.toContain("swell");
  });

  it("prints the wave period when present", () => {
    expect(summarize(output(7)).text).toContain("waves 1.68 m/7 s");
  });

  it("reports missing wind instead of calm northerly wind", () => {
    const result = output(7);
    const [session] = result.sessions;
    session!.wind = { min: 0, max: 0, gustMax: 0, direction: "N" };
    session!.hourly = session!.hourly.map((h) => ({ ...h, windSpeed: null, windGusts: null }));
    const text = summarize(result).text;
    expect(text).toContain("(wind): no wind data; waves 1.68 m/7 s");
    expect(text).not.toContain("0–0 kn");
  });

  it("omits gusts when no hour has a gust reading", () => {
    const result = output(7);
    result.sessions[0]!.hourly = result.sessions[0]!.hourly.map((h) => ({ ...h, windGusts: null }));
    const text = summarize(result).text;
    expect(text).toContain("wind 19–19 kn SW; waves");
    expect(text).not.toContain("gusts");
  });
});

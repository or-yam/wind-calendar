import { describe, expect, it } from "vitest";
import { summarize } from "../../../server/mcp/tool-result";
import type { ForecastOutput } from "../../../server/mcp/forecast-output";

function output(wavePeriod: number): ForecastOutput {
  return {
    meta: {
      locations: ["herzliya"],
      model: "3",
      dataSources: {},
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
        wave: { avgHeight: 1.68, avgPeriod: wavePeriod },
        swell: { avgHeight: 0, avgPeriod: 0 },
        hourly: [{ time: "", timeLocal: "", waveHeight: 1.68, swellHeight: null }],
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
});

import { describe, it, expect } from "vitest";
import { generateIcsEvents } from "../../../server/utils/generateIcsEvents";
import type { LocationSession } from "../../../server/utils/location-sessions";
import type { MatchReason } from "../../../server/utils/filterEvents";
import { readIcsEvents } from "../../helpers/ics-events";

const TZ = "Asia/Jerusalem";

function makeSession(
  startHourOffset: number,
  numHours: number,
  windMin: number,
  windMax: number,
  gustMax: number,
  direction: string,
  overrides: Partial<LocationSession> = {},
): LocationSession {
  const base = new Date("2024-06-15T05:00:00Z"); // 08:00 in Asia/Jerusalem
  const start = new Date(base.getTime() + startHourOffset * 3600000);
  const end = new Date(start.getTime() + numHours * 3600000);
  const conditions = Array.from({ length: numHours }, (_, i) => ({
    date: new Date(start.getTime() + i * 3600000),
    windSpeed: windMin + Math.floor(Math.random() * (windMax - windMin + 1)),
    windGusts: gustMax,
    windDirection: direction === "NW" ? 315 : 0,
    waveHeight: overrides.waveAvg ?? null,
    wavePeriod: overrides.wavePeriodAvg ?? null,
    waveDirection: null,
    swellHeight: null,
    swellPeriod: null,
    swellDirection: null,
  }));
  return {
    location: { id: "beit-yanai", label: "Beit Yanai", tz: TZ },
    start,
    end,
    windMin,
    windMax,
    gustMax,
    dominantDirection: direction,
    waveAvg: 0,
    wavePeriodAvg: 0,
    waveDominantDirection: "N",
    swellHeightAvg: 0,
    swellPeriodAvg: 0,
    matchType: "wind" as MatchReason,
    conditions,
    ...overrides,
  };
}

describe("generateIcsEvents", () => {
  it("single session -> 1 event in ICS output", () => {
    const ics = generateIcsEvents([makeSession(0, 3, 12, 17, 22, "NW")], TZ);
    const count = (ics.match(/BEGIN:VEVENT/g) || []).length;
    expect(count).toBe(1);
  });

  it("title format: Wind prefix with range", () => {
    const ics = generateIcsEvents([makeSession(0, 3, 12, 17, 22, "NW")], TZ);
    expect(ics).toContain("Wind 12-17kn NW");
  });

  it("title starts with the location and the event has a LOCATION field", () => {
    const [event] = readIcsEvents(generateIcsEvents([makeSession(0, 3, 12, 17, 22, "NW")], TZ));
    expect(event.SUMMARY).toBe("Beit Yanai Wind 12-17kn NW");
    expect(event.LOCATION).toBe("Beit Yanai");
    expect(event.DESCRIPTION).toContain("Location: Beit Yanai");
  });

  it("title format: Wind prefix with single value", () => {
    const ics = generateIcsEvents([makeSession(0, 3, 15, 15, 20, "NW")], TZ);
    expect(ics).toContain("Wind 15kn NW");
    expect(ics).not.toContain("15-15kn");
  });

  it("title format: rounds wind speeds", () => {
    const ics = generateIcsEvents([makeSession(0, 3, 12.4, 17.8, 22, "NW")], TZ);
    expect(ics).toContain("Wind 12-18kn NW");
  });

  it("wind-only title shows location then wind data", () => {
    const ics = generateIcsEvents([makeSession(0, 3, 15, 20, 25, "NW", { matchType: "wind" })], TZ);
    expect(readIcsEvents(ics)[0].SUMMARY).toBe("Beit Yanai Wind 15-20kn NW");
  });

  it("wave-only title shows location then wave data", () => {
    const ics = generateIcsEvents(
      [
        makeSession(0, 3, 0, 0, 0, "N", {
          matchType: "wave",
          waveAvg: 1.5,
          wavePeriodAvg: 12,
          waveDominantDirection: "SW",
        }),
      ],
      TZ,
    );
    expect(readIcsEvents(ics)[0].SUMMARY).toBe("Beit Yanai Waves 1.5m 12s SW");
  });

  it("wave title omits period when unknown", () => {
    const ics = generateIcsEvents(
      [
        makeSession(0, 3, 0, 0, 0, "N", {
          matchType: "wave",
          waveAvg: 0.8,
          waveDominantDirection: "W",
        }),
      ],
      TZ,
    );
    expect(readIcsEvents(ics)[0].SUMMARY).toBe("Beit Yanai Waves 0.8m W");
  });

  it("wind+wave title shows location then both parts", () => {
    const ics = generateIcsEvents(
      [
        makeSession(0, 3, 12, 17, 22, "NW", {
          matchType: "both",
          waveAvg: 1.2,
          wavePeriodAvg: 10,
          waveDominantDirection: "SW",
        }),
      ],
      TZ,
    );
    expect(readIcsEvents(ics)[0].SUMMARY).toBe("Beit Yanai Wind 12-17kn NW | Waves 1.2m 10s SW");
  });

  it("titles contain no icon characters", () => {
    const ics = generateIcsEvents(
      [
        makeSession(0, 3, 15, 20, 25, "NW", { matchType: "wind" }),
        makeSession(4, 2, 0, 0, 0, "N", {
          matchType: "wave",
          waveAvg: 1.5,
          wavePeriodAvg: 12,
          waveDominantDirection: "SW",
        }),
        makeSession(7, 2, 12, 17, 22, "NW", {
          matchType: "both",
          waveAvg: 1.2,
          wavePeriodAvg: 10,
          waveDominantDirection: "SW",
        }),
      ],
      TZ,
    );
    for (const event of readIcsEvents(ics)) {
      expect(event.SUMMARY).not.toMatch(/[^\x20-\x7E]/);
    }
  });

  it("description contains hourly breakdown", () => {
    const ics = generateIcsEvents([makeSession(0, 3, 12, 17, 22, "NW")], TZ);
    expect(ics).toContain("kn");
    expect(ics).toContain("gusts");
  });

  it("description includes wave data when available", () => {
    const ics = generateIcsEvents(
      [
        makeSession(0, 3, 12, 17, 22, "NW", {
          matchType: "both",
          waveAvg: 1.2,
          wavePeriodAvg: 10,
        }),
      ],
      TZ,
    );
    expect(ics).toContain("waves");
  });

  it("multiple sessions -> multiple events", () => {
    const sessions = [makeSession(0, 3, 12, 17, 22, "NW"), makeSession(6, 2, 10, 14, 18, "N")];
    const ics = generateIcsEvents(sessions, TZ);
    const count = (ics.match(/BEGIN:VEVENT/g) || []).length;
    expect(count).toBe(2);
  });

  it("ICS output is valid", () => {
    const ics = generateIcsEvents([makeSession(0, 3, 12, 17, 22, "NW")], TZ);
    expect(ics.startsWith("BEGIN:VCALENDAR")).toBe(true);
    expect(ics.trimEnd().endsWith("END:VCALENDAR")).toBe(true);
  });

  it("calendar name is 'Forecast'", () => {
    const ics = generateIcsEvents([makeSession(0, 3, 12, 17, 22, "NW")], TZ);
    expect(ics).toContain("X-WR-CALNAME:Forecast");
  });
});

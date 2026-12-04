import { describe, expect, it } from "vitest";
import type { CalendarConfig } from "../../../shared/types";
import type { WindConditionRaw } from "../../../server/types/wind-conditions";
import { filterEvents } from "../../../server/utils/filterEvents";
import { groupSessions } from "../../../server/utils/groupSessions";
import {
  selectBestLocationSessions,
  type LocationSession,
} from "../../../server/utils/location-sessions";

// The recipe agents get for wind AND waves: enable both filters, keep matchType "both".
const config: CalendarConfig = {
  locations: ["tel-aviv"],
  model: "om_icon",
  minSessionHours: 2,
  windEnabled: true,
  windMin: 18,
  windMax: 35,
  waveEnabled: true,
  waveSource: "total",
  waveHeightMin: 1,
  waveHeightMax: 5,
  wavePeriodMin: 0,
};

const daylight = [
  { sunrise: new Date("2030-06-15T02:00:00Z"), sunset: new Date("2030-06-15T17:00:00Z") },
];

function hours(rows: [hour: number, wind: number, wave: number][]): WindConditionRaw[] {
  return rows.map(([hour, windSpeed, waveHeight]) => ({
    date: new Date(`2030-06-15T${String(hour).padStart(2, "0")}:00:00Z`),
    windSpeed,
    windGusts: windSpeed + 4,
    windDirection: 270,
    waveHeight,
    wavePeriod: 8,
    waveDirection: 270,
    swellHeight: waveHeight,
    swellPeriod: 8,
    swellDirection: 270,
  }));
}

// Mirrors buildLocationSessions: per-spot grouping at 0 h, then ranking and minSessionHours.
function sessionsFor(spots: Record<string, WindConditionRaw[]>, cfg: CalendarConfig) {
  const candidates = Object.entries(spots).flatMap(([id, conditions]): LocationSession[] => {
    const filtered = filterEvents(conditions, {
      ...cfg,
      sunrise: "05:00",
      sunset: "20:00",
      tz: "Asia/Jerusalem",
      daylight,
    });
    return groupSessions(
      filtered.conditions,
      filtered.matchReasons,
      0,
      filtered.daylightByCondition,
    ).map((session) => ({ ...session, location: { id, label: id, tz: "Asia/Jerusalem" } }));
  });
  return selectBestLocationSessions(candidates, cfg);
}

const span = (s: LocationSession) => [s.matchType, s.start.getUTCHours(), s.end.getUTCHours()];

describe("wind AND waves via matchType both", () => {
  const telAviv = hours([
    [4, 20, 0.5],
    [5, 21, 0.6],
    [6, 22, 0.4],
    [7, 20, 1.2],
    [8, 20, 0.6],
    [9, 20, 1.2],
    [10, 22, 1.3],
    [11, 24, 1.1],
    [12, 10, 1.4],
  ]);

  it("for one spot, both-sessions are exactly the hours meeting both filters, with minSessionHours applied", () => {
    const sessions = sessionsFor({ "tel-aviv": telAviv }, config);

    expect(sessions.map(span)).toEqual([
      ["wind", 4, 7],
      ["both", 9, 12],
    ]);
    const both = sessions.filter((s) => s.matchType === "both");
    for (const hour of both.flatMap((s) => s.conditions)) {
      expect(hour.windSpeed).toBeGreaterThanOrEqual(config.windMin);
      expect(hour.waveHeight).toBeGreaterThanOrEqual(config.waveHeightMin);
    }
  });

  it("in a multi-spot feed, a windier wind-only spot can displace a both-match", () => {
    const herzliya = hours([
      [9, 28, 0.3],
      [10, 28, 0.3],
      [11, 28, 0.3],
    ]);
    const sessions = sessionsFor(
      { "tel-aviv": telAviv, herzliya },
      { ...config, locations: ["tel-aviv", "herzliya"] },
    );

    expect(sessions.filter((s) => s.matchType === "both")).toEqual([]);
    expect(sessions.find((s) => s.location.id === "herzliya")).toMatchObject({ matchType: "wind" });
  });
});

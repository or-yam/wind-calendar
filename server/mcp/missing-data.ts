import type { HourlyCondition } from "../../shared/forecast-types.js";

type Hourly = Pick<HourlyCondition, "windSpeed" | "windGusts" | "waveHeight" | "swellHeight">;

/** Whether any hour carries the reading; session aggregates are 0 when none do. */
export const hasWindData = (hourly: readonly Hourly[]) => hourly.some((h) => h.windSpeed != null);
export const hasGustData = (hourly: readonly Hourly[]) => hourly.some((h) => h.windGusts != null);
export const hasWaveData = (hourly: readonly Hourly[]) => hourly.some((h) => h.waveHeight != null);
export const hasSwellData = (hourly: readonly Hourly[]) =>
  hourly.some((h) => h.swellHeight != null);

const listFormat = new Intl.ListFormat("en", { type: "conjunction" });

/** Names the readings some session lacks entirely, so a 0 aggregate isn't read as calm or flat. */
export function missingDataNote(sessions: readonly { hourly: readonly Hourly[] }[]) {
  const missing = [
    sessions.some(({ hourly }) => !hasWindData(hourly)) && "wind",
    sessions.some(({ hourly }) => !hasWaveData(hourly)) && "wave",
    sessions.some(({ hourly }) => !hasSwellData(hourly)) && "swell",
  ].filter((name): name is string => Boolean(name));
  if (missing.length === 0) return undefined;

  const list = listFormat.format(missing);
  return `Some sessions have no ${list} data. Their ${list} aggregates of 0 mean missing data, not calm or flat conditions.`;
}

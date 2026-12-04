import type { HourlyCondition } from "../../shared/forecast-types.js";

type Hourly = Pick<HourlyCondition, "waveHeight" | "swellHeight">;

/** Whether any hour carries wave (or swell) height; session aggregates are 0 when none do. */
export const hasWaveData = (hourly: readonly Hourly[]) => hourly.some((h) => h.waveHeight != null);
export const hasSwellData = (hourly: readonly Hourly[]) =>
  hourly.some((h) => h.swellHeight != null);

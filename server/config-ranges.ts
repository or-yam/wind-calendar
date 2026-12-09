import { Schema } from "effect";
import { WAVE_HEIGHT, WAVE_PERIOD_MIN, WIND_SPEED } from "../shared/forecast-constraints.js";

export const WindRangeSchema = Schema.Struct({
  // oxlint-disable-next-line effecttsgo/schema-number -- Preserve existing range checks and error messages.
  windMin: Schema.Number.check(
    Schema.isGreaterThanOrEqualTo(WIND_SPEED.min, {
      message: `windMin must be >= ${WIND_SPEED.min}`,
    }),
  ),
  // oxlint-disable-next-line effecttsgo/schema-number -- Preserve existing range checks and error messages.
  windMax: Schema.Number.check(
    Schema.isLessThanOrEqualTo(WIND_SPEED.max, {
      message: `windMax must be <= ${WIND_SPEED.max}`,
    }),
  ),
}).check(
  Schema.makeFilter(
    ({ windMin, windMax }) => windMin < windMax || "windMin must be less than windMax",
  ),
);

export const WaveHeightRangeSchema = Schema.Struct({
  // oxlint-disable-next-line effecttsgo/schema-number -- Preserve existing range checks and error messages.
  waveHeightMin: Schema.Number.check(
    Schema.isGreaterThanOrEqualTo(WAVE_HEIGHT.min, {
      message: `waveHeightMin must be >= ${WAVE_HEIGHT.min}`,
    }),
  ),
  // oxlint-disable-next-line effecttsgo/schema-number -- Preserve existing range checks and error messages.
  waveHeightMax: Schema.Number.check(
    Schema.isLessThanOrEqualTo(WAVE_HEIGHT.max, {
      message: `waveHeightMax must be <= ${WAVE_HEIGHT.max}`,
    }),
  ),
}).check(
  Schema.makeFilter(
    ({ waveHeightMin, waveHeightMax }) =>
      waveHeightMin < waveHeightMax || "waveHeightMin must be less than waveHeightMax",
  ),
);

// oxlint-disable-next-line effecttsgo/schema-number -- Positive Infinity remains accepted for compatibility.
export const WavePeriodSchema = Schema.Number.check(
  Schema.isGreaterThanOrEqualTo(WAVE_PERIOD_MIN, {
    message: `wavePeriodMin must be >= ${WAVE_PERIOD_MIN}`,
  }),
);

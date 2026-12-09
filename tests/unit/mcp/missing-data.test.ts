import { expect, test } from "vitest";
import { missingDataNote } from "../../../server/mcp/missing-data";

const hour = (values: Partial<Record<string, number | null>> = {}) => ({
  windSpeed: 18,
  windGusts: 22,
  waveHeight: 1.2,
  swellHeight: 0.8,
  ...values,
});

test("no note when every session has every reading", () => {
  expect(missingDataNote([{ hourly: [hour(), hour({ waveHeight: null })] }])).toBeUndefined();
});

test("names only the readings a session lacks entirely", () => {
  const windguru = { hourly: [hour({ swellHeight: null }), hour({ swellHeight: null })] };
  expect(missingDataNote([windguru])).toBe(
    "Some sessions have no swell data. Their swell aggregates of 0 mean missing data, not calm or flat conditions.",
  );
});

test("lists several missing readings", () => {
  const empty = { hourly: [hour({ windSpeed: null, waveHeight: null, swellHeight: null })] };
  expect(missingDataNote([{ hourly: [hour()] }, empty])).toContain("no wind, wave, and swell data");
});

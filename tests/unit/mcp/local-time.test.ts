import { expect, test } from "vitest";
import { toLocalIso, toLocalWeekday } from "../../../server/mcp/local-time";

test.each([
  // Israel starts DST on the Friday before the last Sunday of March (2026-03-27).
  ["2026-03-26T23:59:00.000Z", "2026-03-27T01:59+02:00"],
  ["2026-03-27T00:00:00.000Z", "2026-03-27T03:00+03:00"],
  // Israel ends DST on the last Sunday of October (2026-10-25).
  ["2026-10-24T22:59:00.000Z", "2026-10-25T01:59+03:00"],
  ["2026-10-24T23:00:00.000Z", "2026-10-25T01:00+02:00"],
  ["2026-12-04T14:35:00.000Z", "2026-12-04T16:35+02:00"],
])("formats %s in Israel local time as %s", (utc, local) => {
  expect(toLocalIso(utc)).toBe(local);
  expect(new Date(local).toISOString()).toBe(new Date(utc).toISOString());
});

test("uses the local calendar day for the weekday", () => {
  expect(toLocalWeekday("2026-12-04T22:30:00.000Z")).toBe("Saturday");
});

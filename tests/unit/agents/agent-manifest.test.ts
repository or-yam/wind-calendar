import { expect, test } from "vitest";
import { locations, models, params } from "../../../shared/agent-manifest";
import { DEFAULTS } from "../../../shared/constants";
import { LOCATIONS } from "../../../shared/locations";
import { MODELS } from "../../../shared/models";

test("lists every supported location with its English and Hebrew name", () => {
  expect(locations.map(({ id }) => id)).toEqual(Object.keys(LOCATIONS));
  for (const { id, label, labelHe, region } of locations) {
    expect(label).toBe(LOCATIONS[id].label);
    expect(labelHe).toMatch(/\p{Script=Hebrew}/u);
    expect(region).toBeTruthy();
  }
});

test("lists every supported model and its matching legacy fallback when available", () => {
  expect(models.map(({ id }) => id)).toEqual(Object.values(MODELS).map(({ id }) => id));
  for (const { id, name, provider, legacyId } of models) {
    expect({ name, provider }).toEqual({ name: MODELS[id].name, provider: MODELS[id].provider });
    if (legacyId !== undefined) {
      expect(MODELS[legacyId].name).toBe(name);
      expect(MODELS[legacyId].provider).toBe("windguru");
    }
  }
});

test("matches API defaults and leaves the legacy location without a default", () => {
  expect(Object.fromEntries(params.map((param) => [param.name, param.default]))).toEqual({
    ...DEFAULTS,
    location: null,
  });
});

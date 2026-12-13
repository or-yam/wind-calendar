import { expect, test } from "vitest";
import { z } from "zod";
import { locations, models, params } from "../../../shared/agent-manifest";
import { filterInputSchema } from "../../../server/mcp/schemas";

type JsonProperty = {
  enum?: unknown[];
  anyOf?: { type: string; enum: unknown[] }[];
  items?: { enum?: unknown[] };
  minimum?: number;
  maximum?: number;
  minItems?: number;
  maxItems?: number;
  description?: string;
};

const schema = z.toJSONSchema(filterInputSchema, { io: "input" }) as {
  properties: Record<string, JsonProperty>;
  required: string[];
};

test("exposes every manifest filter except the legacy location alias", () => {
  const names = params.map(({ name }) => name).filter((name) => name !== "location");
  expect(Object.keys(schema.properties).toSorted()).toEqual(names.toSorted());
  expect(schema.required).toEqual(["locations"]);
});

test("limits locations to every manifest spot ID and the manifest count", () => {
  const locationsParam = params.find(({ name }) => name === "locations")!;
  const property = schema.properties.locations!;
  expect(property.items?.enum).toEqual(locations.map(({ id }) => id));
  expect([property.minItems, property.maxItems]).toEqual([locationsParam.min, locationsParam.max]);
});

test("boolean filters omit the HTTP-only literal note", () => {
  expect(schema.properties.windEnabled!.description).toBe("Wind filter. Default true.");
});

test("takes model IDs, bounds and defaults from the manifest", () => {
  const [ids, numericIds] = schema.properties.model!.anyOf!;
  expect(ids).toMatchObject({ type: "string", enum: models.map(({ id }) => String(id)) });
  expect(numericIds).toMatchObject({ type: "number", enum: [3, 45, 59, 117] });
  expect(filterInputSchema.parse({ locations: ["herzliya"], model: 117 })).toMatchObject({
    model: 117,
  });
  for (const param of params.filter(({ type }) => type === "number")) {
    const property = schema.properties[param.name]!;
    expect(property.minimum).toBe(param.min);
    expect(property.maximum).toBe(param.max);
    expect(property.description).toContain(`Default ${param.default}.`);
  }
});

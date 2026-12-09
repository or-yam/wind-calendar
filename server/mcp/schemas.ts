import { z } from "zod";
import { locations, models, params, type AgentParameter } from "../../shared/agent-manifest.js";

export const locationIds = locations.map(({ id }) => id) as [string, ...string[]];
const modelIds = models.map(({ id }) => String(id)) as [string, ...string[]];
const numericModelIds = models.flatMap(({ id }) => (typeof id === "number" ? [id] : []));
const modelList = models
  .map(
    ({ id, name, provider }) =>
      `${id} (${name}, ${provider === "openmeteo" ? "Open-Meteo" : "Windguru"})`,
  )
  .join(", ");

type FilterName = Exclude<AgentParameter["name"], "location" | "locations">;
type FilterParameter = AgentParameter & { name: FilterName };

/** Parameters exposed as tool filters; `location` is the API's legacy alias for `locations`. */
export const filterParams = params.filter(
  (param): param is FilterParameter => param.name !== "location" && param.name !== "locations",
);

function describe(param: AgentParameter): string {
  const parts = [
    param.name === "model"
      ? `Forecast model: ${modelList}.`
      : param.description.replaceAll("`", ""),
  ];
  parts.push(`Default ${JSON.stringify(param.default)}.`);
  if (param.name.endsWith("Max") && param.max !== undefined) {
    parts.push(`Use ${param.max} when the user gives no upper limit.`);
  }
  return parts.join(" ");
}

function filterSchema(param: AgentParameter): z.ZodType<FilterValue> {
  if (param.type === "boolean") return z.boolean();
  // Numeric Windguru IDs are accepted as numbers too; queries stringify every value.
  if (param.name === "model") return z.union([z.enum(modelIds), z.literal(numericModelIds)]);
  if (param.type === "enum") return z.enum((param.enum ?? []).map(String) as [string, ...string[]]);

  let schema = z.number();
  if (param.min !== undefined) schema = schema.min(param.min);
  if (param.max !== undefined) schema = schema.max(param.max);
  return schema;
}

const locationsParam = params.find(({ name }) => name === "locations")!;

const locationsSchema = z
  .array(
    z.enum(locationIds, {
      error: (issue) =>
        `Unknown spot ID ${JSON.stringify(issue.input)}. Valid IDs: ${locationIds.join(", ")}. Call list_spots to map names.`,
    }),
  )
  .min(locationsParam.min ?? 1)
  .max(locationsParam.max ?? 1)
  .describe(
    `Spot IDs from list_spots, ${locationsParam.min}–${locationsParam.max}. Multiple spots return one combined feed.`,
  );

type FilterValue = string | number | boolean;

const filterShape = Object.fromEntries(
  filterParams.map((param) => [
    param.name,
    filterSchema(param).optional().describe(describe(param)),
  ]),
) as Record<FilterName, z.ZodOptional<z.ZodType<FilterValue>>>;

export const filterInputSchema = z.strictObject({ locations: locationsSchema, ...filterShape });
export type FilterInput = z.infer<typeof filterInputSchema>;

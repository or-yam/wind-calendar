import { filterParams, type FilterInput, type FilterValue } from "./schemas.js";

export type EffectiveFilters = {
  locations: string[];
  model: string;
  minSessionHours: number;
  windEnabled: boolean;
  windMin: number;
  windMax: number;
  waveEnabled: boolean;
  waveSource: string;
  waveHeightMin: number;
  waveHeightMax: number;
  wavePeriodMin: number;
};

/** Manifest defaults overlaid with the caller's input. */
export function effectiveFilters(input: FilterInput): EffectiveFilters {
  const values: Record<string, unknown> = { locations: input.locations };
  for (const { name, default: fallback } of filterParams) {
    values[name] = input[name] ?? fallback;
  }
  values.model = String(values.model);
  return values as EffectiveFilters;
}

function append(query: URLSearchParams, name: string, value: FilterValue | undefined): void {
  if (value !== undefined) query.append(name, String(value));
}

/**
 * Query string for `/api/forecast` or `/api/calendar`.
 * `explicit` writes every filter so a saved subscription survives default changes.
 */
export function toQuery(input: FilterInput, { explicit }: { explicit: boolean }): URLSearchParams {
  const query = new URLSearchParams();
  for (const id of input.locations) query.append("locations", id);

  const values = (explicit ? effectiveFilters(input) : input) as Record<string, unknown>;
  for (const { name } of filterParams) append(query, name, values[name] as FilterValue | undefined);
  return query;
}

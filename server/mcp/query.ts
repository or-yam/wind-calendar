import { filterParams, type FilterInput } from "./schemas.js";

/**
 * Query string for `/api/forecast` or `/api/calendar`.
 * `explicit` writes every filter so a saved subscription survives default changes.
 */
export function toQuery(input: FilterInput, { explicit }: { explicit: boolean }): URLSearchParams {
  const query = new URLSearchParams();
  for (const id of input.locations) query.append("locations", id);

  for (const { name, default: fallback } of filterParams) {
    const value = input[name] ?? (explicit ? fallback : undefined);
    if (value !== undefined) query.append(name, String(value));
  }

  return query;
}

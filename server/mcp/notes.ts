import { caveats } from "../../shared/agent-manifest.js";
import type { ForecastResponse } from "../../shared/forecast-types.js";
import { getProvider } from "../../shared/models.js";
import type { CalendarConfig } from "../../shared/types.js";
import { missingDataNote } from "./missing-data.js";

const plain = (text: string) => text.replaceAll("`", "");

export const andHint = plain(caveats.windAndWaves);
export const orDisclosure = plain(caveats.subscriptionOr);

const horizons = {
  openmeteo: "Open-Meteo data covers about 7 days ahead",
  windguru:
    "Windguru data covers 7–15 days ahead depending on the model (GFS and IFS reach about two weeks)",
} as const;

/** Forecast horizon of the providers that actually supplied this response. */
export function horizonNote(dataSources: Record<string, string>): string | undefined {
  const sources = [...new Set(Object.values(dataSources))].filter((s) => s in horizons);
  if (sources.length === 0) return undefined;
  return `${sources.map((s) => horizons[s as keyof typeof horizons]).join("; ")}.`;
}

export function describeFilters(f: CalendarConfig): string {
  const active = [
    f.windEnabled && `wind ${f.windMin}–${f.windMax} kn`,
    f.waveEnabled &&
      `${f.waveSource === "swell" ? "swell" : "total waves"} ${f.waveHeightMin}–${f.waveHeightMax} m` +
        (f.wavePeriodMin > 0 ? `, period ≥ ${f.wavePeriodMin} s` : ""),
  ].filter(Boolean);
  const filters = active.length > 0 ? active.join(" OR ") : "none (wind and waves both off)";
  return `Active filters: ${filters}; sessions ≥ ${f.minSessionHours} h; model ${f.model}; daylight only.`;
}

/** Interpretation notes that apply to this forecast call. */
export function forecastNotes(f: CalendarConfig, response: ForecastResponse): string[] {
  const notes: string[] = [];
  if (f.windEnabled && f.waveEnabled)
    notes.push(`${plain(caveats.windOrWaves)} ${andHint} ${orDisclosure}`);
  if (!f.windEnabled && !f.waveEnabled) notes.push("Both filters are off, so nothing can match.");

  if (response.sessions.length === 0) {
    notes.push(`${plain(caveats.emptySessions)} ${describeFilters(f)}`);
  } else {
    notes.push(plain(caveats.forecastSafety));
  }

  const horizon = horizonNote(response.meta.dataSources);
  if (horizon) notes.push(horizon);
  if (f.locations.length > 1) notes.push(plain(caveats.overlappingSpots));

  const missing = missingDataNote(response.sessions);
  if (missing) notes.push(missing);

  const requestedProvider = getProvider(f.model);
  const fallbacks = Object.entries(response.meta.dataSources)
    .filter(([, source]) => source === "windguru" && requestedProvider === "openmeteo")
    .map(([spot]) => spot);
  if (fallbacks.length > 0) {
    notes.push(
      `Open-Meteo failed for ${fallbacks.join(", ")}; the equivalent Windguru model supplied that data.`,
    );
  }

  notes.push(caveats.attribution);
  return notes;
}

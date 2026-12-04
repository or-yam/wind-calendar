import { caveats } from "../../shared/agent-manifest.js";
import type { ForecastResponse } from "../../shared/forecast-types.js";
import type { EffectiveFilters } from "./query.js";

const plain = (text: string) => text.replaceAll("`", "");

export const andHint =
  "For wind AND waves together, call with both filters on and minSessionHours 0, then keep only hourly entries meeting both.";

export const orDisclosure =
  "When the user wants both, tell them the service and calendar feeds match wind OR waves, so a subscription cannot require both.";

export function describeFilters(f: EffectiveFilters): string {
  const active = [
    f.windEnabled && `wind ${f.windMin}–${f.windMax} kn`,
    f.waveEnabled &&
      `${f.waveSource === "swell" ? "swell" : "total waves"} ${f.waveHeightMin}–${f.waveHeightMax} m` +
        (f.wavePeriodMin > 0 ? `, period ≥ ${f.wavePeriodMin} s` : ""),
  ].filter(Boolean);
  const filters = active.length > 0 ? active.join(" OR ") : "none (wind and waves both off)";
  return `Active filters: ${filters}; sessions ≥ ${f.minSessionHours} h; model ${f.model}; daylight only; about 7 days ahead.`;
}

/** Interpretation notes that apply to this forecast call. */
export function forecastNotes(f: EffectiveFilters, response: ForecastResponse): string[] {
  const notes: string[] = [];
  if (f.windEnabled && f.waveEnabled)
    notes.push(`${plain(caveats.windOrWaves)} ${andHint} ${orDisclosure}`);
  if (!f.windEnabled && !f.waveEnabled) notes.push("Both filters are off, so nothing can match.");

  if (response.sessions.length === 0) {
    notes.push(`${plain(caveats.emptySessions)} ${describeFilters(f)}`);
  } else {
    notes.push(plain(caveats.forecastSafety));
  }

  if (f.locations.length > 1) notes.push(plain(caveats.overlappingSpots));

  const missing = response.sessions.some(({ hourly }) =>
    hourly.some((h) => h.waveHeight == null || h.swellHeight == null),
  );
  if (missing) notes.push(plain(caveats.missingData));

  const fallbacks = Object.entries(response.meta.dataSources)
    .filter(([, source]) => source === "windguru" && f.model.startsWith("om_"))
    .map(([spot]) => spot);
  if (fallbacks.length > 0) {
    notes.push(
      `Open-Meteo failed for ${fallbacks.join(", ")}; the equivalent Windguru model supplied that data.`,
    );
  }

  notes.push(caveats.attribution);
  return notes;
}

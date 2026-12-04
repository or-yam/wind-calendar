import { hebrewLocations } from "./hebrew-locations";
import { LOCATIONS } from "./locations";
import {
  getWindguruFallback,
  MODELS,
  type ModelId,
  type Provider,
  type WindguruModelId,
} from "./models";

export { params, type AgentParameter } from "./agent-params";

export const BASE_URL = "https://wind-calendar.vercel.app";

type LocationId = keyof typeof LOCATIONS;

const regions = {
  ashkelon: "Mediterranean south",
  atlit: "Mediterranean north",
  "bat-galim": "Mediterranean north",
  "bat-yam": "Mediterranean central",
  "beit-yanai": "Mediterranean central",
  bezet: "Mediterranean north",
  caesarea: "Mediterranean central",
  eilat: "Eilat / Red Sea",
  hadera: "Mediterranean central",
  herzliya: "Mediterranean central",
  "kiryat-yam": "Mediterranean north",
  "maagan-michael": "Mediterranean north",
  naharia: "Mediterranean north",
  "sea-of-galilee": "Kinneret",
  "shave-ziyyon": "Mediterranean north",
  "tel-aviv": "Mediterranean central",
  zichron: "Mediterranean north",
} as const satisfies Record<LocationId, string>;

export type AgentLocation = {
  id: LocationId;
  label: string;
  labelHe: string;
  region: (typeof regions)[LocationId];
};

export const locations: readonly AgentLocation[] = (Object.keys(LOCATIONS) as LocationId[]).map(
  (id) => ({ id, label: LOCATIONS[id].label, labelHe: hebrewLocations[id], region: regions[id] }),
);

export type AgentModel = {
  id: ModelId;
  name: string;
  provider: Provider;
  legacyId?: WindguruModelId;
};

export const models: readonly AgentModel[] = Object.values(MODELS).map(({ id, name, provider }) => {
  const legacyId = provider === "openmeteo" ? getWindguruFallback(id) : null;
  return { id, name, provider, ...(legacyId === null ? {} : { legacyId }) };
});

export const caveats = {
  windOrWaves:
    "With both filters enabled, an hour qualifies when it meets the wind range or the selected wave thresholds. Use `matchType` to identify which filters matched.",
  windAndWaves:
    "For wind AND waves, enable both filters and keep sessions whose `matchType` is `both`; `minSessionHours` applies to them. Fetch each spot separately, since a multi-spot feed can drop overlapping matches.",
  subscriptionOr:
    "A calendar feed with both filters also contains wind-only and wave-only events, so tell a user who wants both that a subscription cannot require both.",
  missingData:
    "Values in `hourly` can be `null`. A wave or swell aggregate of 0 can mean missing data, so check the hourly values before describing the sea as flat.",
  emptySessions:
    "A successful response with an empty `sessions` array means no forecast sessions matched. Keep conclusions scoped to the active filters and offer to relax them.",
  overlappingSpots:
    "A combined multi-spot feed keeps one spot per overlapping forecast timestamp. Fetch each spot separately to compare all opportunities.",
  forecastSafety:
    "Treat results as forecast windows. Report relevant direction and gusts. Leave suitability and safety judgments to the rider.",
  attribution:
    "Credit the sources used for the forecast. [Open-Meteo](https://open-meteo.com/) data is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit [Windguru](https://www.windguru.cz/) when it supplies data.",
} as const;

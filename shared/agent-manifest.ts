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
  emptySessions:
    "A successful response with an empty `sessions` array means no forecast sessions matched. Report the active filters and offer to relax them.",
  overlappingSpots:
    "A combined multi-spot feed keeps one spot per overlapping forecast timestamp. Fetch each spot separately to compare all opportunities.",
  forecastSafety:
    "Treat results as forecast windows. Leave safety judgments to the rider and report relevant direction and gusts.",
  attribution:
    "Credit [Open-Meteo](https://open-meteo.com/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and [Windguru](https://www.windguru.cz/) when used.",
} as const;

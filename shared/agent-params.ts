import { DEFAULTS } from "./constants";
import {
  LOCATION_COUNT,
  SESSION_HOURS,
  WAVE_HEIGHT,
  WAVE_PERIOD_MIN,
  WAVE_SOURCES,
  WIND_SPEED,
} from "./forecast-constraints";
import { LOCATIONS } from "./locations";
import { MODELS } from "./models";

type ParameterName = keyof typeof DEFAULTS | "location";

type ParameterDetails = {
  type: "string" | "number" | "boolean" | "enum" | "list";
  min?: number;
  max?: number;
  enum?: readonly (string | number)[];
  description: string;
};

export type AgentParameter = ParameterDetails & {
  name: ParameterName;
  default: string | number | boolean | readonly string[] | null;
};

const locationIds = Object.keys(LOCATIONS);

const details: Record<ParameterName, ParameterDetails> = {
  locations: {
    type: "list",
    ...LOCATION_COUNT,
    enum: locationIds,
    description: "Location IDs, comma-separated or repeated. Order breaks ranking ties.",
  },
  location: {
    type: "string",
    enum: locationIds,
    description: "Legacy single location ID. Use `locations` when both are present.",
  },
  model: {
    type: "enum",
    enum: Object.values(MODELS).map(({ id }) => id),
    description: "Forecast model ID. See the model table.",
  },
  minSessionHours: {
    type: "number",
    ...SESSION_HOURS,
    description: "Minimum grouped session duration in hours.",
  },
  windEnabled: {
    type: "boolean",
    description: "Wind filter. Use literal `true` or `false`.",
  },
  windMin: {
    type: "number",
    min: WIND_SPEED.min,
    description: "Minimum sustained wind in knots.",
  },
  windMax: {
    type: "number",
    max: WIND_SPEED.max,
    description: "Maximum sustained wind in knots. Must exceed `windMin`.",
  },
  waveEnabled: {
    type: "boolean",
    description: "Wave filter. Use literal `true` or `false`.",
  },
  waveSource: {
    type: "enum",
    enum: WAVE_SOURCES,
    description: "`total` for total waves or `swell` for swell.",
  },
  waveHeightMin: {
    type: "number",
    min: WAVE_HEIGHT.min,
    description: "Minimum selected wave/swell height in meters.",
  },
  waveHeightMax: {
    type: "number",
    max: WAVE_HEIGHT.max,
    description: "Maximum selected wave/swell height in meters. Must exceed `waveHeightMin`.",
  },
  wavePeriodMin: {
    type: "number",
    min: WAVE_PERIOD_MIN,
    description: "Minimum selected wave/swell period in seconds.",
  },
};

export const params: readonly AgentParameter[] = (Object.keys(details) as ParameterName[]).map(
  (name) => ({
    name,
    default: name === "location" ? null : DEFAULTS[name],
    ...details[name],
  }),
);

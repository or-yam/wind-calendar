import type {
  ForecastResponse,
  ForecastSession,
  HourlyCondition,
} from "../../shared/forecast-types.ts";

function objectSchema<Shape extends object>(properties: Record<keyof Shape, object>) {
  return { type: "object", properties, required: Object.keys(properties) };
}

const timestamp = { type: "string", format: "date-time", description: "UTC timestamp." };
const cardinal = { type: "string", description: "Cardinal direction." };
const knots = { type: "integer", description: "Knots, rounded." };
const height = { type: "number", description: "Meters, rounded to two decimal places." };
const period = { type: "integer", description: "Seconds, rounded." };
const nullableNumber = (description: string) => ({ type: ["number", "null"], description });

const hourly = objectSchema<HourlyCondition>({
  time: timestamp,
  windSpeed: nullableNumber("Sustained wind in knots."),
  windGusts: nullableNumber("Wind gusts in knots."),
  windDirection: { ...cardinal, type: ["string", "null"] },
  windDirectionDeg: nullableNumber("Wind direction in degrees (0–360)."),
  waveHeight: nullableNumber("Total wave height in meters."),
  wavePeriod: nullableNumber("Total wave period in seconds."),
  waveDirection: { ...cardinal, type: ["string", "null"] },
  swellHeight: nullableNumber("Swell height in meters."),
  swellPeriod: nullableNumber("Swell period in seconds."),
});

const session = objectSchema<ForecastSession>({
  location: objectSchema<ForecastSession["location"]>({
    id: { type: "string" },
    label: { type: "string" },
  }),
  start: timestamp,
  end: timestamp,
  matchType: { type: "string", enum: ["wind", "wave", "both"] },
  wind: objectSchema<ForecastSession["wind"]>({
    min: knots,
    max: knots,
    gustMax: knots,
    direction: cardinal,
  }),
  wave: objectSchema<ForecastSession["wave"]>({
    avgHeight: height,
    avgPeriod: period,
    direction: cardinal,
  }),
  swell: objectSchema<ForecastSession["swell"]>({ avgHeight: height, avgPeriod: period }),
  hourly: { type: "array", items: hourly },
});

export const forecastSchema = objectSchema<ForecastResponse>({
  meta: objectSchema<ForecastResponse["meta"]>({
    location: { type: "string", description: "First requested location ID." },
    locations: { type: "array", items: { type: "string" } },
    model: { type: ["string", "integer"], description: "Requested forecast model ID." },
    dataSource: { type: "string", description: "Comma-separated forecast data sources." },
    dataSources: { type: "object", additionalProperties: { type: "string" } },
    generatedAt: timestamp,
  }),
  sessions: { type: "array", items: session },
});

export const apiErrorSchema = {
  type: "object",
  required: ["error", "status", "message"],
  properties: {
    error: { const: true },
    status: { type: "integer" },
    statusText: { type: "string" },
    message: { type: "string" },
    data: {
      type: "object",
      properties: {
        error: { type: "string" },
        code: { type: "string" },
        suggestion: { type: "string" },
      },
    },
  },
};

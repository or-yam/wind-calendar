import { z } from "zod";
import type {
  ForecastResponse,
  ForecastSession,
  HourlyCondition,
} from "../../shared/forecast-types.js";

// Declare only what this layer guarantees; nullable API fields stay loose for schema portability.
const hourly = z.looseObject({ time: z.string(), timeLocal: z.string() });

const session = z.looseObject({
  location: z.looseObject({ id: z.string(), label: z.string() }),
  start: z.string(),
  end: z.string(),
  startLocal: z.string(),
  endLocal: z.string(),
  weekdayLocal: z.string(),
  matchType: z.enum(["wind", "wave", "both"]),
  wind: z.looseObject({}),
  wave: z.looseObject({}),
  swell: z.looseObject({}),
  hourly: z.array(hourly),
});

export const forecastOutputSchema = z.object({
  meta: z.looseObject({
    locations: z.array(z.string()),
    dataSources: z.record(z.string(), z.string()),
    generatedAt: z.string(),
    timeZone: z.string(),
  }),
  sessions: z.array(session),
  notes: z.array(z.string()),
});

export type ForecastOutput = {
  meta: ForecastResponse["meta"] & { timeZone: string };
  sessions: (Omit<ForecastSession, "hourly"> & {
    startLocal: string;
    endLocal: string;
    weekdayLocal: string;
    hourly: (HourlyCondition & { timeLocal: string })[];
  })[];
  notes: string[];
};

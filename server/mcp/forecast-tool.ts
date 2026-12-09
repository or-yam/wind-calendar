import { Effect, Match } from "effect";
import type { CallToolResult, McpServer } from "@modelcontextprotocol/server";
import type { ForecastResponse } from "../../shared/forecast-types.js";
import { ForecastApiRejected, type ForecastApiError } from "../errors.js";
import { runLoggedEffect } from "../utils/logging.js";
import { apiHeaders, resolveApiBase } from "./api-base.js";
import { fetchForecast } from "./forecast-api.js";
import { forecastOutputSchema, type ForecastOutput } from "./forecast-output.js";
import { LOCAL_TIME_ZONE, toLocalIso, toLocalWeekday } from "./local-time.js";
import { andHint, forecastNotes } from "./notes.js";
import { toQuery } from "./query.js";
import { filterInputSchema, type FilterInput } from "./schemas.js";
import { summarize, toolError } from "./tool-result.js";
import { validateQuery } from "./validate-query.js";

const description = `Wind and wave forecast sessions for 1–3 Israeli spots, with Israel local times and hourly data. Use the default filters unless the user specifies thresholds. Report results under those filters and offer to relax them if no windows match. Compare models or spots with one call per model or spot using identical filters. Filters combine with OR. ${andHint} Wave-only: windEnabled false, waveEnabled true.`;

function withLocalTimes(response: ForecastResponse, notes: string[]): ForecastOutput {
  return {
    meta: { ...response.meta, timeZone: LOCAL_TIME_ZONE },
    sessions: response.sessions.map((session) => ({
      ...session,
      startLocal: toLocalIso(session.start),
      endLocal: toLocalIso(session.end),
      weekdayLocal: toLocalWeekday(session.start),
      hourly: session.hourly.map((hour) => ({ ...hour, timeLocal: toLocalIso(hour.time) })),
    })),
    notes,
  };
}

const errorResult = Match.type<ForecastApiError>().pipe(
  Match.tag("ForecastApiRejected", (e) => toolError(`Invalid forecast request: ${e.message}`)),
  Match.tag("ForecastApiRateLimited", (e) =>
    toolError(
      `Forecast API rate limit reached. Retry after ${e.retryAfterSeconds ?? 60} seconds and report the forecast as temporarily unavailable until then.`,
    ),
  ),
  Match.tag("ForecastApiUnavailable", () =>
    toolError(
      "Forecast unavailable right now. Tell the user the forecast could not be fetched and try again later.",
    ),
  ),
  Match.exhaustive,
);

export function runForecast(input: FilterInput, base: string): Promise<CallToolResult> {
  const query = toQuery(input, { explicit: false });
  const url = `${base}/api/forecast?${query}`;
  return validateQuery(query).pipe(
    Effect.mapError(({ message }) => new ForecastApiRejected({ message })),
    Effect.flatMap((filters) =>
      fetchForecast(url, apiHeaders(base)).pipe(
        Effect.map((response) => {
          const output = withLocalTimes(response, forecastNotes(filters, response));
          return { structuredContent: output, content: [summarize(output)] };
        }),
      ),
    ),
    Effect.catch((error) => Effect.succeed(errorResult(error))),
    runLoggedEffect,
  );
}

export function registerForecastTool(server: McpServer): void {
  server.registerTool(
    "get_forecast",
    {
      title: "Get wind and wave forecast",
      description,
      inputSchema: filterInputSchema,
      outputSchema: forecastOutputSchema,
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    (input, ctx) => runForecast(input, resolveApiBase(ctx.http?.req)),
  );
}

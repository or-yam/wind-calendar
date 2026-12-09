import { Effect } from "effect";
import { z } from "zod";
import type { ForecastResponse } from "../../shared/forecast-types.js";
import {
  ForecastApiRateLimited,
  ForecastApiRejected,
  ForecastApiUnavailable,
  type ForecastApiError,
} from "../errors.js";
import { providerFetch } from "../utils/http.js";

const TIMEOUT_MS = 20_000;

const readJson = (response: Response): Effect.Effect<unknown> =>
  Effect.tryPromise(() => response.json()).pipe(Effect.orElseSucceed(() => null));

function apiMessage(body: unknown): string | undefined {
  if (typeof body !== "object" || body === null) return undefined;
  const { data, message } = body as { data?: { error?: unknown }; message?: unknown };
  if (typeof data?.error === "string") return data.error;
  return typeof message === "string" ? message : undefined;
}

const utc = z.iso.datetime();
const aggregate = z.looseObject({});

/** The fields the MCP layer reads without further checks. */
const responseShape = z.looseObject({
  meta: z.looseObject({ dataSources: z.record(z.string(), z.string()) }),
  sessions: z.array(
    z.looseObject({
      start: utc,
      end: utc,
      wind: aggregate,
      wave: aggregate,
      swell: aggregate,
      hourly: z.array(z.looseObject({ time: utc })),
    }),
  ),
});

function isForecastResponse(body: unknown): body is ForecastResponse {
  return responseShape.safeParse(body).success;
}

/** GET the public `/api/forecast`, classifying failures for the MCP tool. */
export function fetchForecast(
  url: string,
  headers: Record<string, string>,
): Effect.Effect<ForecastResponse, ForecastApiError> {
  return request(url, headers).pipe(
    Effect.tapErrorTag("ForecastApiUnavailable", (error) =>
      Effect.logWarning("mcp_forecast_unavailable").pipe(
        Effect.annotateLogs({ url, errorTag: error._tag, errorMessage: error.message }),
      ),
    ),
  );
}

function request(
  url: string,
  headers: Record<string, string>,
): Effect.Effect<ForecastResponse, ForecastApiError> {
  return Effect.gen(function* () {
    const response = yield* providerFetch(url, { headers, timeoutMs: TIMEOUT_MS }).pipe(
      Effect.mapError((cause) => new ForecastApiUnavailable({ message: cause.message, cause })),
    );
    const body = yield* readJson(response);

    if (response.status === 400) {
      return yield* new ForecastApiRejected({ message: apiMessage(body) ?? "Invalid request" });
    }

    if (response.status === 429) {
      const retryAfter = Number(response.headers.get("retry-after"));
      yield* Effect.logWarning("mcp_forecast_rate_limited").pipe(
        Effect.annotateLogs({ url, retryAfter, errorTag: "ForecastApiRateLimited" }),
      );
      return yield* new ForecastApiRateLimited({
        message: apiMessage(body) ?? "Too many requests",
        ...(Number.isFinite(retryAfter) && retryAfter > 0 && { retryAfterSeconds: retryAfter }),
      });
    }

    if (!response.ok || !isForecastResponse(body)) {
      return yield* new ForecastApiUnavailable({
        message: `Forecast API returned ${response.status}${apiMessage(body) ? `: ${apiMessage(body)}` : ""}`,
      });
    }

    return body;
  });
}

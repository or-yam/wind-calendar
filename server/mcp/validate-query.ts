import { Effect } from "effect";
import type { CalendarConfig } from "../../shared/types.js";
import { parseQueryParams } from "../config.js";
import { ConfigError } from "../errors.js";

/** Run the API's own query parser on the exact query a tool sends or links to. */
export const validateQuery = (query: URLSearchParams): Effect.Effect<CalendarConfig, ConfigError> =>
  Effect.try({
    try: () => parseQueryParams(query),
    catch: (cause) =>
      new ConfigError({ cause, message: cause instanceof Error ? cause.message : String(cause) }),
  });

import { Effect } from "effect";
import { parseQueryParams } from "../config.js";
import { ConfigError } from "../errors.js";

/** Run the API's own query parser on the exact query a tool sends or links to. */
export const validateQuery = (query: URLSearchParams): Effect.Effect<void, ConfigError> =>
  Effect.try({
    try: () => void parseQueryParams(query),
    catch: (cause) =>
      new ConfigError({ cause, message: cause instanceof Error ? cause.message : String(cause) }),
  });

/** The parser's message when the API would answer 400, otherwise `undefined`. */
export const queryError = (query: URLSearchParams): string | undefined =>
  Effect.runSync(
    validateQuery(query).pipe(
      Effect.match({ onFailure: (error) => error.message, onSuccess: () => undefined }),
    ),
  );

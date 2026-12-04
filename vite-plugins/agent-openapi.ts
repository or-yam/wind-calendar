import { BASE_URL, caveats, params, type AgentParameter } from "../shared/agent-manifest.ts";
import { apiErrorSchema, forecastSchema } from "./agent-response-schemas.ts";

function queryParameter({
  name,
  type,
  description,
  min,
  max,
  enum: values,
  default: value,
}: AgentParameter) {
  const parameter = { name, in: "query", description };
  if (type === "list") {
    return {
      ...parameter,
      style: "form",
      explode: false,
      schema: {
        type: "array",
        items: { type: "string", enum: values },
        minItems: min,
        maxItems: max,
        default: value,
      },
    };
  }

  return {
    ...parameter,
    schema: {
      type: name === "model" ? ["string", "integer"] : type === "enum" ? "string" : type,
      enum: values,
      minimum: min,
      maximum: max,
      default: value ?? undefined,
    },
  };
}

const parameters = params.map(queryParameter);
const errorContent = { "application/json": { schema: { $ref: "#/components/schemas/ApiError" } } };
const errors = {
  "400": {
    description: "Invalid query or unsupported forecast configuration.",
    content: errorContent,
  },
  "429": {
    description: "The service or an upstream provider is rate limiting requests.",
    headers: {
      "Retry-After": {
        description: "Seconds to wait when the service rate limit is reached.",
        schema: { type: "integer", minimum: 1 },
      },
    },
    content: errorContent,
  },
  "5XX": { description: "Internal or upstream forecast failure.", content: errorContent },
};

export const openApiDocument = {
  openapi: "3.1.0",
  info: { title: "Wind Calendar API", version: "1.0.0" },
  servers: [{ url: BASE_URL }],
  security: [],
  paths: {
    "/api/forecast": {
      get: {
        operationId: "getForecast",
        summary: "Get matching wind and wave forecast sessions",
        description: `${caveats.windOrWaves} ${caveats.windAndWaves} ${caveats.emptySessions} ${caveats.missingData}`,
        parameters,
        responses: {
          "200": {
            description: "Forecast metadata and sessions.",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/ForecastResponse" } },
            },
          },
          ...errors,
        },
      },
    },
    "/api/calendar": {
      get: {
        operationId: "getCalendar",
        summary: "Get an iCalendar feed of matching forecast sessions",
        description: caveats.overlappingSpots,
        parameters,
        responses: {
          "200": {
            description: "iCalendar subscription feed.",
            content: { "text/calendar": { schema: { type: "string" } } },
          },
          ...errors,
        },
      },
    },
  },
  components: {
    schemas: {
      ForecastResponse: forecastSchema,
      ApiError: apiErrorSchema,
    },
  },
};

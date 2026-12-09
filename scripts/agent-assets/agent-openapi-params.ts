import { params, type AgentParameter } from "../../shared/agent-manifest.ts";

function queryParameter({
  name,
  type,
  description,
  httpNote,
  min,
  max,
  enum: values,
  default: value,
}: AgentParameter) {
  const parameter = {
    name,
    in: "query",
    description: [description, httpNote].filter(Boolean).join(" "),
  };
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

/** OpenAPI query parameters shared by `/api/forecast` and `/api/calendar`. */
export const parameters = params.map(queryParameter);

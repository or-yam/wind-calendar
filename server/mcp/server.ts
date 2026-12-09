import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { errorDetails } from "../utils/error-details.js";
import { writeLog } from "../utils/logging.js";
import { registerForecastTool } from "./forecast-tool.js";
import { registerSpotsTool } from "./spots-tool.js";
import { registerSubscriptionTool } from "./subscription-tool.js";

const instructions = [
  "Wind Calendar: wind and wave forecasts and calendar feeds for Israeli windsurf, kitesurf, wing and surf spots.",
  "Map the user's spot words in any language to a spot ID with list_spots; for an unsupported spot, say so, suggest nearby spots and wait for a choice.",
  "Write the entire reply in the user's language, including calendar setup steps. Label forecast times as Israel local time. Treat an unspecified weekend as Friday–Saturday in Israel. Leave suitability and safety judgments to the rider.",
].join("\n");

function createServer(): McpServer {
  const server = new McpServer({ name: "wind-calendar", version: "1.0.0" }, { instructions });
  registerSpotsTool(server);
  registerForecastTool(server);
  registerSubscriptionTool(server);
  return server;
}

// Stateless: a fresh server per request, 2025-era clients served statelessly, and no
// `subscriptions/listen` streams, so nothing holds a serverless connection open.
const handler = createMcpHandler(createServer, {
  legacy: "stateless",
  maxSubscriptions: 0,
  onerror: (error) => writeLog("warning", "mcp_handler_error", errorDetails(error)),
});

export const mcpHandler = (request: Request): Promise<Response> => handler.fetch(request);

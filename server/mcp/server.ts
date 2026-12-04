import { createMcpHandler } from "mcp-handler";
import { registerForecastTool } from "./forecast-tool.js";
import { registerSpotsTool } from "./spots-tool.js";
import { registerSubscriptionTool } from "./subscription-tool.js";

const instructions = [
  "Wind Calendar: wind and wave forecasts and calendar feeds for Israeli windsurf, kitesurf, wing and surf spots.",
  "Map the user's spot words in any language to a spot ID with list_spots; for an unsupported spot, say so, suggest nearby spots and wait for a choice.",
  "Answer in the user's language using the local times provided; forecasts are not safety advice.",
].join("\n");

export const mcpHandler = createMcpHandler(
  (server) => {
    registerSpotsTool(server);
    registerForecastTool(server);
    registerSubscriptionTool(server);
  },
  {
    serverInfo: { name: "wind-calendar", version: "1.0.0" },
    instructions,
    maxSubscriptions: 0,
    telemetry: false,
  },
);

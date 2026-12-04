import { defineHandler } from "nitro";
import { observedHandler } from "../utils/observed-handler.js";
import { mcpHandler } from "../mcp/server.js";

// Returns the transport's web Response untouched so SSE streams pass through.
export default defineHandler(observedHandler("/mcp", (event) => mcpHandler(event.req)));

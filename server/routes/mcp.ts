import { defineHandler } from "nitro";
import { mcpHandler } from "../mcp/server.js";

export default defineHandler((event) => mcpHandler(event.req));

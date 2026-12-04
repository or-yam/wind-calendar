import { defineHandler } from "nitro";
import { createMcpHandler } from "mcp-handler";
import { z } from "zod";

const pingOutput = z.object({
  pong: z.literal(true),
  message: z.string(),
  timestamp: z.string(),
});

const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      "ping",
      {
        title: "Ping",
        description: "Health check. Echoes an optional message with the server time.",
        inputSchema: z.object({ message: z.string().max(200).optional() }),
        outputSchema: pingOutput,
        annotations: { readOnlyHint: true, openWorldHint: true },
      },
      async ({ message }) => {
        const result = {
          pong: true as const,
          message: message ?? "pong",
          timestamp: new Date().toISOString(),
        };
        return {
          structuredContent: result,
          content: [{ type: "text", text: JSON.stringify(result) }],
        };
      },
    );
  },
  {
    serverInfo: { name: "wind-calendar", version: "0.1.0" },
    maxSubscriptions: 0,
  },
);

export default defineHandler((event) => handler(event.req));

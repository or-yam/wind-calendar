import { z } from "zod";
import { locations } from "../../shared/agent-manifest.js";
import type { McpServer } from "@modelcontextprotocol/server";
import { text } from "./tool-result.js";

const outputSchema = z.object({
  spots: z.array(
    z.object({ id: z.string(), label: z.string(), labelHe: z.string(), region: z.string() }),
  ),
});

export function listSpots(): z.infer<typeof outputSchema> {
  return {
    spots: locations.map(({ id, label, labelHe, region }) => ({ id, label, labelHe, region })),
  };
}

export function registerSpotsTool(server: McpServer): void {
  server.registerTool(
    "list_spots",
    {
      title: "List forecast spots",
      description:
        "Supported Israeli wind and wave spots: ID, English name, Hebrew name, region. Use it to map the user's spot words in any language to an ID, or to suggest nearby spots for an unsupported one.",
      outputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    () => {
      const result = listSpots();
      const lines = result.spots.map((s) => `${s.id}: ${s.label} / ${s.labelHe} (${s.region})`);
      return { structuredContent: result, content: [text(lines.join("\n"))] };
    },
  );
}

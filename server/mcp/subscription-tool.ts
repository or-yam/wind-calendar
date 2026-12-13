import { Effect } from "effect";
import { z } from "zod";
import { caveats } from "../../shared/agent-manifest.js";
import type { McpServer } from "@modelcontextprotocol/server";
import type { CalendarConfig } from "../../shared/types.js";
import { resolveApiBase } from "./api-base.js";
import { describeFilters, orDisclosure } from "./notes.js";
import { toQuery } from "./query.js";
import { filterInputSchema, type FilterInput } from "./schemas.js";
import { text, toolError } from "./tool-result.js";
import { validateQuery } from "./validate-query.js";

const description =
  "Calendar subscription (ICS feed) URL for forecast windows at 1–3 Israeli spots, with Apple, Google and Outlook setup steps. Takes the same filters as get_forecast; wave-only: windEnabled false, waveEnabled true. The user adds the feed in their calendar app; report it as added only after they confirm.";

const outputSchema = z.object({
  httpsUrl: z.string(),
  webcalUrl: z.string(),
  instructions: z.object({ apple: z.string(), google: z.string(), outlook: z.string() }),
  notes: z.array(z.string()),
});

type Subscription = z.infer<typeof outputSchema>;

export function buildSubscription(input: FilterInput, base: string) {
  const query = toQuery(input, { explicit: true });
  const httpsUrl = `${base}/api/calendar?${query}`;
  return validateQuery(query).pipe(Effect.map((filters) => subscriptionDetails(httpsUrl, filters)));
}

function subscriptionDetails(httpsUrl: string, filters: CalendarConfig): Subscription {
  return {
    httpsUrl,
    webcalUrl: httpsUrl.replace(/^https?:/, "webcal:"),
    instructions: {
      apple: "Open webcalUrl on the iPhone or Mac and confirm. On Mac, set Auto-refresh.",
      google:
        "On a computer at calendar.google.com: Other calendars + → From URL → paste httpsUrl → Add calendar. It then syncs to phones.",
      outlook:
        "Outlook on the web: Calendar → Add calendar → Subscribe from web → paste httpsUrl. Updates can take over 24 hours.",
    },
    notes: [
      describeFilters(filters),
      ...(filters.windEnabled && filters.waveEnabled
        ? [`${caveats.windOrWaves.replaceAll("`", "")} ${orDisclosure}`]
        : []),
      "Calendar apps display events in the calendar's timezone. Event descriptions use Israel local time.",
      "Calendar apps refresh subscriptions on their own schedule, so updates can lag by hours. To change filters, replace the subscription URL.",
    ],
  };
}

export function registerSubscriptionTool(server: McpServer): void {
  server.registerTool(
    "get_calendar_subscription",
    {
      title: "Get forecast calendar subscription",
      description,
      inputSchema: filterInputSchema,
      outputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    (input, ctx) =>
      Effect.runSync(
        buildSubscription(input, resolveApiBase(ctx.http?.req)).pipe(
          Effect.match({
            onFailure: (error) => toolError(`Invalid calendar request: ${error.message}`),
            onSuccess: (subscription) => ({
              structuredContent: subscription,
              content: [text(JSON.stringify(subscription, null, 2))],
            }),
          }),
        ),
      ),
  );
}

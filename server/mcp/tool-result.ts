import type { CallToolResult, TextContent } from "@modelcontextprotocol/server";
import type { ForecastOutput } from "./forecast-output.js";

export function toolError(message: string): CallToolResult {
  return { isError: true, content: [{ type: "text", text: message }] };
}

export function text(value: string): TextContent {
  return { type: "text", text: value };
}

function sessionLine(session: ForecastOutput["sessions"][number]): string {
  const { wind, wave, swell } = session as unknown as {
    wind: { min: number; max: number; gustMax: number; direction: string };
    wave: { avgHeight: number; avgPeriod: number };
    swell: { avgHeight: number; avgPeriod: number };
  };
  const endTime = session.endLocal.slice(11);
  return (
    `- ${session.location.id} ${session.weekdayLocal} ${session.startLocal} → ${endTime} (${session.matchType}): ` +
    `wind ${wind.min}–${wind.max} kn ${wind.direction}, gusts ${wind.gustMax} kn; ` +
    `waves ${wave.avgHeight} m/${wave.avgPeriod} s; swell ${swell.avgHeight} m/${swell.avgPeriod} s`
  );
}

/** Short text twin of the structured forecast for clients that only read text content. */
export function summarize(output: ForecastOutput): TextContent {
  const { sessions, notes, meta } = output;
  const header = `${sessions.length} session(s) for ${meta.locations.join(", ")}, model ${meta.model}, times in ${meta.timeZone}. Hourly data is in structuredContent.`;
  return text(
    [header, ...sessions.map(sessionLine), "Notes:", ...notes.map((n) => `- ${n}`)].join("\n"),
  );
}

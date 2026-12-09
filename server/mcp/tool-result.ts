import type { CallToolResult, TextContent } from "@modelcontextprotocol/server";
import type { ForecastOutput } from "./forecast-output.js";
import { hasGustData, hasSwellData, hasWaveData, hasWindData } from "./missing-data.js";

export function toolError(message: string): CallToolResult {
  return { isError: true, content: [{ type: "text", text: message }] };
}

export function text(value: string): TextContent {
  return { type: "text", text: value };
}

function seaState(label: string, height: number, period: number): string {
  return period > 0 ? `${label} ${height} m/${period} s` : `${label} ${height} m`;
}

function windText({ wind, hourly }: ForecastOutput["sessions"][number]): string {
  if (!hasWindData(hourly)) return "no wind data";
  const gusts = hasGustData(hourly) ? `, gusts ${wind.gustMax} kn` : "";
  return `wind ${wind.min}–${wind.max} kn ${wind.direction}${gusts}`;
}

function sessionLine(session: ForecastOutput["sessions"][number]): string {
  const { wave, swell, hourly } = session;
  const endTime = session.endLocal.slice(11);
  const parts = [
    windText(session),
    hasWaveData(hourly) && seaState("waves", wave.avgHeight, wave.avgPeriod),
    hasSwellData(hourly) && seaState("swell", swell.avgHeight, swell.avgPeriod),
  ].filter(Boolean);
  return `- ${session.location.id} ${session.weekdayLocal} ${session.startLocal} → ${endTime} (${session.matchType}): ${parts.join("; ")}`;
}

/** Short text twin of the structured forecast for clients that only read text content. */
export function summarize(output: ForecastOutput): TextContent {
  const { sessions, notes, meta } = output;
  const header = `${sessions.length} session(s) for ${meta.locations.join(", ")}, model ${meta.model}, times in ${meta.timeZone}. Hourly data is in structuredContent.`;
  return text(
    [header, ...sessions.map(sessionLine), "Notes:", ...notes.map((n) => `- ${n}`)].join("\n"),
  );
}

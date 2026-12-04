import { createEvents, type DateArray, type EventAttributes } from "ics";
import type { LocationSession } from "./location-sessions";
import { degreesToCardinal } from "./groupSessions";
import { toLocalTimeString } from "./timezone";
import { WIND_ICON, WAVE_ICON } from "../../shared/constants";

export function dateToTuple(date: Date, tz: string): [number, number, number, number, number] {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes): number => {
    const part = parts.find((p) => p.type === type);
    const raw = Number(part!.value);
    if (type === "hour" && raw === 24) return 0;
    return raw;
  };

  return [get("year"), get("month"), get("day"), get("hour"), get("minute")];
}

function formatWindPart(session: LocationSession): string {
  const windMin = Math.round(session.windMin);
  const windMax = Math.round(session.windMax);
  const wind = windMin === windMax ? `${windMin}kn` : `${windMin}-${windMax}kn`;
  return `${WIND_ICON} ${wind} ${session.dominantDirection}`;
}

function formatWavePart(session: LocationSession): string {
  const height = session.waveAvg.toFixed(1);
  const period = session.wavePeriodAvg > 0 ? ` ${Math.round(session.wavePeriodAvg)}s` : "";
  return `${WAVE_ICON} ${height}m${period} ${session.waveDominantDirection}`;
}

function formatConditions(session: LocationSession): string {
  switch (session.matchType) {
    case "wind":
      return formatWindPart(session);
    case "wave":
      return formatWavePart(session);
    case "both":
      return `${formatWindPart(session)} | ${formatWavePart(session)}`;
  }
}

function formatTitle(session: LocationSession): string {
  return `${session.location.label} ${formatConditions(session)}`;
}

function formatDescription(session: LocationSession): string {
  const conditions = session.conditions
    .map((c) => {
      const time = toLocalTimeString(c.date, session.location.tz);
      const speed = c.windSpeed != null ? `${c.windSpeed}kn` : "?kn";
      const gusts = c.windGusts != null ? `gusts ${c.windGusts}kn` : "";
      const dir = c.windDirection != null ? degreesToCardinal(c.windDirection) : "?";
      const wave =
        c.waveHeight != null
          ? `  waves ${c.waveHeight.toFixed(1)}m${c.wavePeriod != null ? ` ${Math.round(c.wavePeriod)}s` : ""}`
          : "";
      return `${time}  ${speed}  ${gusts}  ${dir}${wave}`;
    })
    .join("\n");
  return `Location: ${session.location.label}\n${conditions}`;
}

export function generateIcsEvents(sessions: LocationSession[], _tz?: string): string {
  const events: EventAttributes[] = sessions.map((session) => ({
    uid: `wind-calendar-v1/${encodeURIComponent(session.location.id)}/${session.start.getTime()}/${session.end.getTime()}@wind-calendar.vercel.app`,
    title: formatTitle(session),
    location: session.location.label,
    start: dateToTuple(session.start, "UTC") as DateArray,
    startInputType: "utc" as const,
    startOutputType: "utc" as const,
    end: dateToTuple(session.end, "UTC") as DateArray,
    endInputType: "utc" as const,
    endOutputType: "utc" as const,
    description: formatDescription(session),
  }));

  const { error, value } = createEvents(events, {
    calName: "Forecast",
  });

  if (error) {
    throw error;
  }

  return value!;
}

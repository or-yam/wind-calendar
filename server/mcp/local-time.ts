export const LOCAL_TIME_ZONE = "Asia/Jerusalem";

const formatter = new Intl.DateTimeFormat("en-US", {
  timeZone: LOCAL_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  weekday: "long",
  timeZoneName: "longOffset",
});

type LocalParts = Record<Intl.DateTimeFormatPartTypes, string>;

function localParts(utc: string): LocalParts {
  const parts = formatter.formatToParts(new Date(utc));
  return Object.fromEntries(parts.map(({ type, value }) => [type, value])) as LocalParts;
}

/** ISO 8601 local time with offset, e.g. `2026-03-27T03:00+03:00`. */
export function toLocalIso(utc: string): string {
  const p = localParts(utc);
  const offset = p.timeZoneName === "GMT" ? "+00:00" : p.timeZoneName.replace("GMT", "");
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}${offset}`;
}

/** English weekday name in local time, e.g. `Friday`. */
export function toLocalWeekday(utc: string): string {
  return localParts(utc).weekday;
}

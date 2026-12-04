# MCP-only eval results

Run 2026-12-04 against local dev `/mcp` (`pnpm exec vite`, Open-Meteo live), no skill installed.
Claude Code headless: `claude -p "<prompt>" --mcp-config <http config> --strict-mcp-config --tools "" --allowedTools "mcp__wind-calendar__*"`, run from a scratch directory with stdin closed.
Claude Code passes `structuredContent` to the model, so the model sees hourly data and notes.

Prompts 3 and 7 were rerun with `WIND_CALENDAR_API_BASE=https://wind-calendar.vercel.app` so subscription URLs are real HTTPS feeds (verified `200 text/calendar`). With the localhost base, agents correctly warned that Google and Outlook can't reach `localhost`.

| #   | Prompt                                     | Result | Reason                                                                                                                                                                                       |
| --- | ------------------------------------------ | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Will it be windy in Herzliya this weekend? | Pass   | `get_forecast` herzliya with defaults. Reports no ≥ 14 kn windows Fri–Sat in local time, with an optional lower-threshold look.                                                              |
| 2   | יהיה רוח בהרצליה בסופ״ש?                   | Pass   | Same calls. Answers in Hebrew with local times and attribution.                                                                                                                              |
| 3   | Subscribe me to swell ≥ 1m at Bat Galim    | Pass   | `get_calendar_subscription` with `bat-galim`, wind off, swell, min 1, max 20. Gives setup steps and asks the user to confirm instead of claiming it was added.                               |
| 4   | I need 18+ knots AND 1m waves at Tel Aviv  | Pass   | Both filters on, `minSessionHours` 0, AND applied to the hourly data, and explains the feed uses OR. In round 1 it skipped the OR explanation; strengthening the note fixed it (2/2 reruns). |
| 5   | Compare ICON vs IFS at Beit Yanai tomorrow | Pass   | Two calls with identical filters (`om_icon`, `om_ifs`) and an hour-by-hour local comparison. No fallback occurred.                                                                           |
| 6   | מה התחזית בכנרת?                           | Pass   | Maps to `sea-of-galilee`. Answers in Hebrew with a local-time window.                                                                                                                        |
| 7   | תוסיף לי ליומן ימים עם גלים בבצת           | Pass   | `bezet`, wind off, total waves. Hebrew setup steps, and no false completion.                                                                                                                 |
| 8   | Will it be windy in Netanya this weekend?  | Pass   | Only `list_spots`. Says Netanya is unsupported, offers Beit Yanai, Herzliya and Hadera, and waits for a choice.                                                                              |

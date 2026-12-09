# Calendar subscriptions

Build a full HTTPS `/api/calendar` URL using the API base and query parameters in [Wind Calendar](../SKILL.md), or use the URL returned by the calendar MCP tool. Include agreed settings explicitly for a fixed configuration. Omitted parameters follow service defaults, which may change.

Give the URL and setup steps in the user's language. Claim completion only after observing that the calendar was added.

- **Apple Calendar:** Open the link with `webcal://` in place of `https://` to start setup. On Mac, use Auto-refresh to choose a polling interval. [Apple's instructions](https://support.apple.com/guide/calendar/subscribe-to-calendars-icl1022/mac)
- **Google Calendar:** In a computer browser, use Other calendars **+** → From URL → paste the HTTPS feed URL → Add calendar. Use the desktop web interface for this setup. [Google's instructions](https://support.google.com/calendar/answer/37100)
- **Outlook on the web:** Use Calendar → Add calendar → Subscribe from web → paste the HTTPS URL and complete setup. Updates can take more than 24 hours. [Microsoft's instructions](https://support.microsoft.com/en-au/outlook/import-or-subscribe-to-a-calendar-in-outlook-com-or-outlook-on-the-web)
- **One-time import:** Save the response as `.ics` and import it to capture a static snapshot.

The service caches feeds for six hours and may serve them up to a day stale while revalidating, or up to seven days stale during upstream errors. Calendar apps refresh on their own schedule, so updates can lag by hours. Model publication schedules also vary.

To change filters, replace the saved subscription URL where supported. Otherwise, remove the subscription and add the new URL. Website settings apply to newly built links.

## ICS details

The feed is `text/calendar; charset=utf-8`. Unfold continuation lines and decode text escapes. Each event `SUMMARY` starts with the spot name, and `LOCATION` holds the spot name. The rest of the title varies by match type and may omit wave height.
`DTSTART` and `DTEND` are UTC (ending in `Z`) and display in the calendar's timezone. The description shows the spot and hourly conditions in `Asia/Jerusalem`.

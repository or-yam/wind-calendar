---
name: wind-calendar
description: Wind and wave forecasts for Israeli windsurf, kitesurf, wing and surf spots, including Herzliya, Tel Aviv, Beit Yanai, Bat Galim, Kinneret and Eilat. Use to find windy or wavy windows, compare spots or forecast models, or subscribe to a forecast calendar.
---

# Wind Calendar

<!-- generated:service -->

Use the public API at `https://wind-calendar.vercel.app`. No API key is required.

<!-- /generated -->

If `wind-calendar` MCP tools are available, use them instead of raw HTTP.

## Forecast steps

1. Map the user's spot words in any language to an exact ID in the spot table. Ask for a spot if it is unclear. For an unsupported spot, say so, suggest nearby supported spots, and wait for the user to choose one before fetching.
2. For a calendar subscription, follow [Calendar subscriptions](references/subscriptions.md) with the agreed spot and filters. For a subscription-only request, provide the link and setup steps in the user's language and stop there.
3. Fetch live sessions with `GET /api/forecast` using the user's filters and defaults for omitted settings. Compare models or spots with one fetch per model or spot and identical filters. If a result has no matching sessions in the requested dates, report the empty result under those filters. Ask the user before fetching with relaxed filters.
4. Answer in the user's language. Treat an unspecified weekend as Friday–Saturday in Israel. Report matching dates and time ranges in the requested date window with the spot, sustained wind range, gusts, direction, and available wave or swell data. Convert UTC timestamps with the IANA timezone `Asia/Jerusalem` (or the user's requested timezone) to account for daylight saving time, and label the timezone. Use knots for wind and gusts, meters for wave and swell height, and seconds for periods.

<!-- generated:missing-data -->

- Values in `hourly` can be `null`. A wave or swell aggregate of 0 can mean missing data, so check the hourly values before describing the sea as flat.

<!-- /generated -->

`meta.generatedAt` gives the response generation time. Model run times are separate.

## Spots

<!-- generated:locations -->

| ID               | Spot                 | Hebrew name     | Region                |
| ---------------- | -------------------- | --------------- | --------------------- |
| `ashkelon`       | Ashkelon             | אשקלון          | Mediterranean south   |
| `atlit`          | Atlit                | עתלית           | Mediterranean north   |
| `bat-galim`      | Bat Galim (Haifa)    | בת גלים (חיפה)  | Mediterranean north   |
| `bat-yam`        | Bat Yam              | בת ים           | Mediterranean central |
| `beit-yanai`     | Beit Yanai           | בית ינאי        | Mediterranean central |
| `bezet`          | Bezet (Rosh Hanikra) | בצת (ראש הנקרה) | Mediterranean north   |
| `caesarea`       | Caesarea             | קיסריה          | Mediterranean central |
| `eilat`          | Eilat                | אילת            | Eilat / Red Sea       |
| `hadera`         | Hadera               | חדרה            | Mediterranean central |
| `herzliya`       | Herzliya             | הרצליה          | Mediterranean central |
| `kiryat-yam`     | Kiryat Yam           | קריית ים        | Mediterranean north   |
| `maagan-michael` | Maagan Michael       | מעגן מיכאל      | Mediterranean north   |
| `naharia`        | Naharia              | נהריה           | Mediterranean north   |
| `sea-of-galilee` | Kinneret             | כנרת            | Kinneret              |
| `shave-ziyyon`   | Shave Ziyyon         | שבי ציון        | Mediterranean north   |
| `tel-aviv`       | Tel Aviv             | תל אביב         | Mediterranean central |
| `zichron`        | Zichron Yaakov       | זכרון יעקב      | Mediterranean north   |

<!-- /generated -->

## Parameters

The JSON forecast and ICS calendar feed accept the same query parameters. Numeric bounds apply even when the corresponding filter is off. For an explicit minimum with no user-specified cap, use the allowed maximum.

<!-- generated:params -->

| Parameter         | Default      | Bounds  | Meaning                                                                        |
| ----------------- | ------------ | ------- | ------------------------------------------------------------------------------ |
| `locations`       | `beit-yanai` | 1–3 IDs | Location IDs, comma-separated or repeated. Order breaks ranking ties.          |
| `location`        | —            | —       | Legacy single location ID. `locations` takes precedence when both are present. |
| `model`           | `om_icon`    | —       | Forecast model ID. See the model table.                                        |
| `minSessionHours` | `1`          | 0–24    | Minimum grouped session duration in hours.                                     |
| `windEnabled`     | `true`       | —       | Wind filter. Only the literal `true` enables it.                               |
| `windMin`         | `14`         | ≥ 0     | Minimum sustained wind in knots.                                               |
| `windMax`         | `35`         | ≤ 200   | Maximum sustained wind in knots. Must exceed `windMin`.                        |
| `waveEnabled`     | `false`      | —       | Wave filter. Only the literal `true` enables it.                               |
| `waveSource`      | `total`      | —       | `total` for total waves or `swell` for swell.                                  |
| `waveHeightMin`   | `0.5`        | ≥ 0     | Minimum selected wave/swell height in meters.                                  |
| `waveHeightMax`   | `3`          | ≤ 20    | Maximum selected wave/swell height in meters. Must exceed `waveHeightMin`.     |
| `wavePeriodMin`   | `0`          | ≥ 0     | Minimum selected wave/swell period in seconds.                                 |

<!-- /generated -->

Examples:

- Best of two spots at 18–30 kn: `/api/forecast?locations=herzliya,tel-aviv&windMin=18&windMax=30`
- Swell only, at least 1 m: `/api/forecast?locations=bat-galim&windEnabled=false&waveEnabled=true&waveSource=swell&waveHeightMin=1&waveHeightMax=20`
- Wind and waves, then keep `matchType` `both`: `/api/forecast?locations=tel-aviv&windMin=18&waveEnabled=true&waveHeightMin=1&waveHeightMax=20`

### Models

<!-- generated:models -->

| ID        | Model         | Provider   | Fallback ID |
| --------- | ------------- | ---------- | ----------- |
| `3`       | GFS 13 km     | Windguru   | —           |
| `45`      | ICON 13 km    | Windguru   | —           |
| `59`      | GDPS 15 km    | Windguru   | —           |
| `117`     | IFS-HRES 9 km | Windguru   | —           |
| `om_gfs`  | GFS 13 km     | Open-Meteo | `3`         |
| `om_icon` | ICON 13 km    | Open-Meteo | `45`        |
| `om_gdps` | GDPS 15 km    | Open-Meteo | `59`        |
| `om_ifs`  | IFS-HRES 9 km | Open-Meteo | `117`       |

<!-- /generated -->

Numeric IDs request Windguru directly. Open-Meteo can fall back to the corresponding Windguru model. Check `meta.dataSources` or the `X-Data-Source` and `X-Fallback-Used` headers for the actual source. Model performance varies with the spot and conditions.

## Filtering semantics

<!-- generated:wind-qualification -->

- With both filters enabled, an hour qualifies when it meets the wind range or the selected wave thresholds. Use `matchType` to identify which filters matched.
- For wind AND waves, enable both filters and keep sessions whose `matchType` is `both`; `minSessionHours` applies to them. Fetch each spot separately, since a multi-spot feed can drop overlapping matches.
- In every wind AND waves answer, explain that a calendar subscription uses OR and also includes wind-only and wave-only events.

<!-- /generated -->

- Enable at least one filter to get matches. For wave-only results, use `windEnabled=false&waveEnabled=true`. Missing wave data rules out a wave match, while wind can still qualify.
- Direction and gust limits require filtering the `hourly` samples yourself.
- Only future daylight samples qualify. Sessions are clipped to sunrise and sunset before the minimum-duration check. Open-Meteo covers about seven days. Windguru models cover 7–15 days depending on the model.

<!-- generated:overlapping-spots -->

- A combined multi-spot feed keeps one spot per overlapping forecast timestamp. Fetch each spot separately to compare all opportunities.

<!-- /generated -->

- Combined feeds rank wind matches by sustained wind first when wind is enabled, then wave matches by selected wave height when waves are enabled. Location order breaks remaining ties. The service regroups the winning samples and reapplies minimum duration.

## Errors and interpretation

- **400:** Read the validation error and correct the location, model, or bounds.
- **429:** Wait as directed by `Retry-After` before retrying.
- **Upstream failure or 5xx:** Report forecast unavailability.

<!-- generated:interpretation -->

- A successful response with an empty `sessions` array means no forecast sessions matched. Keep conclusions scoped to the active filters and offer to relax them.
- Treat results as forecast windows. Report relevant direction and gusts. Leave suitability and safety judgments to the rider.
- Credit the sources used for the forecast. [Open-Meteo](https://open-meteo.com/) data is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit [Windguru](https://www.windguru.cz/) when it supplies data.

<!-- /generated -->

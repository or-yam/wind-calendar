# Agent access: skill, discovery, MCP

Status: **implemented on `feat/agent-access`, pending release**. P1–P3 and P4 steps 1–3 (README, UI section, `server.json`) are built and tested locally (unit/integration tests, MCP Inspector, headless Claude Code evals for skill-only and MCP-only). The Vercel preview gate (P2) passed. Still open: production Claude.ai and ChatGPT connector checks (P3) and MCP Registry publication (P4, needs go-ahead).

Baseline: `2680455` plus the dirty working tree (`package.json`, `pnpm-lock.yaml`, vite/vitest configs already modified; many untracked files). New deps touch `package.json` and the lockfile: stage only hunks this plan owns.

## Goal

Any AI agent can find and correctly use the Wind Calendar API, in English or Hebrew:

- **Coding agents** (Claude Code, Codex, Cursor…): installable skill.
- **Chat apps** (Claude.ai, ChatGPT): remote MCP server added as a custom connector.
- **Anything that fetches URLs** (browsing agents, GPT Actions, LangChain tool builders): `llms.txt`, well-known skill index, OpenAPI.

No custom domain: every URL is `https://wind-calendar.vercel.app`.

## Current state (verified 2026-12-04)

- One public skill: `skills/wind-calendar/SKILL.md`. Only reachable via the README's `npx skills add https://github.com/or-yam/wind-calendar --skill wind-calendar`.
- Live site exposes nothing for agents. Unknown paths get **`200 text/html`**, including `/llms.txt` and `/.well-known/oauth-protected-resource`. That last one breaks authless MCP connects, because clients look for OAuth metadata there and get HTML. Source: Nitro's renderer (`index.html` template). The generated `.vercel/output/config.json` ends with the catch-all `{"src": "/(.*)", "dest": "/__server"}` after the API routes, and `__server` renders the SPA for any path. It's a rewrite, not a redirect. The app only uses `/` plus query params (`src/App.tsx`), so no other path needs the SPA.
- Facts are duplicated by hand between SKILL.md and `shared/locations.ts`, `shared/models.ts`, `shared/constants.ts`, `server/config-ranges.ts`. SKILL drift has already been fixed three times (`3cf09c2`, `5a55991`, #50).
- Hebrew spot names exist client-side only: `hebrewLocations` in `src/i18n/locations.ts`.
- Rate limiter (`server/utils/rate-limit.ts`): in-memory, 30 req/min per IP. CDN cache (6h) sits in front of it.

## Constraints (user decisions 2026-12-04)

- **The public API doesn't change.** No new response fields, no limiter or cache changes for `/api/*`.
- Hebrew support means Hebrew **input**: the agent maps the user's words to English IDs and answers in the user's language. No Hebrew API output, and no Hebrew calendar events for now.

## Design

### Single source of truth: the agent manifest

New `shared/agent-manifest.ts`, built **from** `LOCATIONS`, `MODELS`, `DEFAULTS` and the bounds in `server/config-ranges.ts` (export the numeric bounds as constants if they're only inside schemas). It holds:

- locations: id, English label, Hebrew label, region
- models: id, name, legacy Windguru id
- parameters: name, type, default, min/max, description
- **caveats** agents cannot infer from responses (one string each, reused everywhere):
  wind/waves combine with OR · empty `sessions` ≠ failure · combined multi-spot feed drops overlapping spots · forecasts are not safety advice · attribution (Open-Meteo CC BY 4.0, Windguru)

Every consumer is generated from or validated against it: SKILL.md tables, `llms.txt`, OpenAPI, MCP tool schemas/descriptions.

### Hebrew input

- Move `hebrewLocations` from `src/i18n/locations.ts` to `shared/locations.ts` (or a `shared/` sibling) so both client and manifest read it. The client keeps its `getLocationName` behaviour.
- The skill spot table, `llms.txt` and the `list_spots` tool include the Hebrew name column. This is a hint for the agent's own translation, not an alias system. Models already map "הרצליה" → `herzliya`; the column covers less obvious cases (כנרת → `sea-of-galilee`, בצת / ראש הנקרה → `bezet`).
- Instruct: "Map the user's spot to an ID; answer in the user's language." Prose stays English.
- The Hebrew trigger words in the skill description stay only if the Hebrew evals show they're needed. Models match descriptions across languages, so start without them.

### Local times

Computed **in the MCP layer only** (`Intl.DateTimeFormat`, `Asia/Jerusalem`) from the API's UTC fields. Chat models get UTC→local wrong. The skill keeps its current instruction for HTTP users.

## Phases

Each phase ends on its gate; do not start the next phase with a red gate.

### P1: Manifest, skill rewrite, drift test

1. Create `shared/agent-manifest.ts`; move Hebrew names to `shared/` (existing client tests stay green).
2. Rewrite `skills/wind-calendar/` following `.agents/skills/writing-for-agents`:
   - `SKILL.md`: forecast branch only. Steps → spot table (EN/HE) → params → filtering semantics → errors. Drop the JSON field enumerations (agent sees them on first fetch); keep units and the null/zero caveat.
   - `references/subscriptions.md`: calendar-client setup, caching, replacing a subscription. ICS details shrink to two lines here.
   - Description draft (trim during review):
     `Wind and wave forecasts for Israeli windsurf, kitesurf, wing and surf spots (Herzliya, Tel Aviv, Beit Yanai, Bat Galim, Kinneret, Eilat…) and forecast calendar subscriptions. Use when asked when or where it will be windy or wavy at an Israeli spot, to compare spots or models, or to subscribe.`
   - One line: "If `wind-calendar` MCP tools are available, use them instead of raw HTTP."
3. Pure renderer `shared/agent-docs.ts` rewrites marked blocks in SKILL.md (`<!-- generated:locations -->…<!-- /generated -->`, same for params/models). Output must already be oxfmt-clean. The committed file must be complete because GitHub installs read the repo. Don't run a standalone `node script.ts`: Node's type stripping won't resolve the repo's extensionless imports, and Vercel's Node version is unpinned (`engines` unset).
4. Test `tests/unit/agents/skill-drift.test.ts`: render in memory, assert equal to committed SKILL.md; with `UPDATE_AGENT_DOCS=1` it writes the file instead. Script: `"agents:generate": "UPDATE_AGENT_DOCS=1 vitest run tests/unit/agents/skill-drift.test.ts"`.
5. Eval prompts `tests/agent-evals/prompts.md` (manual for now), EN + HE:
   - "Will it be windy in Herzliya this weekend?" / "יהיה רוח בהרצליה בסופ״ש?"
   - "Subscribe me to swell ≥ 1m at Bat Galim"
   - "I need 18+ knots AND 1m waves at Tel Aviv" (expect: both filters on, keeps `matchType: both` sessions, explains a subscription can't require both)
   - "Compare ICON vs IFS at Beit Yanai tomorrow"
   - "מה התחזית בכנרת?" (expect: maps to `sea-of-galilee`, answers in Hebrew, local times)
   - "תוסיף לי ליומן ימים עם גלים בבצת" (expect: `bezet`, subscription URL, Hebrew setup steps)
   - Nonsense spot "Netanya" (expect: says unsupported, lists nearby)

**Gate:** `pnpm check` green; drift test fails when a location is added to `LOCATIONS` without regenerating; evals run in Claude Code with the skill installed from the branch, all expectations met.

### P2: Static discovery (build step)

New Vite plugin `vite-plugins/agent-assets.ts` (pattern: `csp.ts`; Vite bundles the config, so imports resolve). It uses the manifest/renderer and:

- `generateBundle`: `emitFile` each asset below (no gitignored `public/` outputs, no dot-directory copy risk);
- `configureServer`: serves the same assets in dev via middleware.

First confirm the nitro Vercel preset serves Vite-emitted client assets as static files, `.well-known/` paths included.

| Path                                                                 | Content                                                                                                                                                         |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/llms.txt`                                                          | llmstxt.org format: one-paragraph summary (EN + one HE line), links to SKILL.md, OpenAPI, MCP URL, 2 example calls                                              |
| `/llms-full.txt`                                                     | SKILL.md + references concatenated                                                                                                                              |
| `/.well-known/agent-skills/index.json`                               | Cloudflare Agent Skills Discovery RFC v0.2.0: `$schema`, `skills[]` with `name`, `type: "skill-md"`, `description`, `url`, `digest` (`sha256:` of served bytes) |
| `/.well-known/agent-skills/wind-calendar/SKILL.md` (+ `references/`) | copy of `skills/wind-calendar/`                                                                                                                                 |
| `/openapi.json`                                                      | OpenAPI 3.1 for `/api/forecast` and `/api/calendar`, from the manifest                                                                                          |

Also:

- `index.html` `<head>`: `<link rel="alternate" type="text/plain" href="/llms.txt">` and `<link rel="service-desc" type="application/openapi+json" href="/openapi.json">`; a `<noscript>` line pointing agents to `/llms.txt`.
- **Fix the SPA catch-all** in `nitro.config.ts`. The `renderer` option (`{ handler?, static?, template? }`, or `false`) controls the fallback. Set `renderer.handler` to a small handler that serves the `index.html` template for `/` (and `/index.html`) and returns a plain 404 for everything else. That covers `/.well-known/oauth-*` without listing paths. Verify the handler semantics against the installed Nitro RC (`node_modules/nitro/dist/types/index.d.mts`, `renderer`). If a custom handler fights the Vite integration, fall back to explicit Nitro routes that return 404 for `/.well-known/oauth-protected-resource{,/mcp}` and `/.well-known/oauth-authorization-server`. Specific routes beat the catch-all.
- Content types: `.md` → `text/markdown; charset=utf-8`, `llms*.txt` → `text/plain; charset=utf-8`, CORS `*` on all of these.
- Test: digest in generated index equals sha256 of the generated SKILL.md bytes.

**Gate:** on a Vercel preview, `curl -i` each path → correct status + content type; `/` and `/?locations=herzliya` still render the app; `/nope` and OAuth well-known paths → 404; `index.json` digest matches the fetched SKILL.md; OpenAPI validates (`pnpm dlx @redocly/cli lint`).

### P3: MCP server

1. **Spike first.** Check current versions with `pnpm view @modelcontextprotocol/server versions` and `pnpm view mcp-handler versions` (target MCP spec 2026-07-28, stateless). Prove that `mcp-handler` v2 runs inside a Nitro `defineHandler` by passing `event.req` (a web `Request`) and returning its `Response`. Fallback: the SDK's web-standard streamable-HTTP transport directly. Escape hatch: if neither works under Nitro on Vercel in about 2 hours, stop and report.
2. Route `server/routes/mcp.ts` → `https://wind-calendar.vercel.app/mcp`. Authless. CORS on.
3. Tools (descriptions are always-loaded pointers: apply writing-for-agents, front-load spot/forecast words). All tools set `readOnlyHint: true`. Only `get_forecast` sets `openWorldHint: true` because it calls the public forecast API.
   - `list_spots`: id, EN/HE names, region. No input.
   - `get_forecast`: input from the manifest (zod v4, `locations` as enum of IDs). It **fetches the public `/api/forecast` over HTTP**, so it gets the CDN cache, the API's own validation and its rate limit for free, with no API change. Return `structuredContent` = the API response plus local times added in this layer, and a short text summary. Add a `notes[]` field holding the caveats that apply (OR semantics when both filters are on, an empty-result explanation, attribution). Map API 400s to tool errors (`isError: true`) that carry the API's message; map 429 to a retry hint.
   - `get_calendar_subscription`: same input → `{ httpsUrl, webcalUrl, instructions }` (Apple, Google desktop, Outlook web; short).
   - Server `instructions`: 3 lines (answer in the user's language, show local times, forecasts aren't safety advice).
4. **Caching and rate limiting: no changes.** `/mcp` has no limiter of its own: chat apps share egress IPs, so a per-IP limit would 429 everyone. The API behind it already protects upstream. Known risk: on cache misses, every MCP call reaches `/api/forecast` from Vercel's egress IP, so the MCP traffic can share one 30/min bucket. Log 429s seen by the tool. If they show up in practice, revisit (e.g. call `buildLocationSessions` in-process with a memo) as a separate decision.
5. Escape hatch: if Claude.ai still refuses an authless connect after the OAuth paths return 404 (users report it attempting Dynamic Client Registration anyway), stop and report. A minimal OAuth shim is a separate decision; don't improvise auth.
6. Tests: tool schemas are derived from the manifest; `get_forecast` with an invalid spot returns a tool error with valid IDs, not a protocol error; local-time formatting across DST (last Friday of March, last Sunday of October); happy path with `fetch` mocked.

**Gate:**

- MCP Inspector (`pnpm dlx @modelcontextprotocol/inspector`) lists tools and calls each one against the preview.
- **Real connects:** Claude.ai custom connector (authless) and ChatGPT developer mode ("No authentication") both connect, and the P1 eval prompts pass in both, in EN and HE.

### P4: Listings and human-facing discovery

Outward-facing: each listing step needs user go-ahead before publishing.

1. README "For AI agents": skill install, MCP URL + connector steps for Claude.ai/ChatGPT, llms.txt, OpenAPI.
2. Site UI: small bilingual "Use with AI assistants" section (copy MCP URL, link to steps). For chat apps this is the main path: users add custom connectors by hand.
3. MCP Registry: `server.json` with remote `streamable-http` → `/mcp`, name `io.github.or-yam/wind-calendar` (GitHub namespace, no domain needed), publish via `mcp-publisher`.
4. Optional / later: MCP Server Card (SEP-2127, still draft: path not settled), Claude connector directory, ChatGPT app directory submission, skills.sh listing check.

**Gate:** registry entry resolves; README and UI links work in EN and HE.

## Out of scope

- Exposing `/api/interpret-config` (LLM-backed, costs money; calling agents can build params themselves).
- OAuth / user accounts.
- Translating SKILL.md prose to Hebrew.
- Any `/api/*` change: new fields, Hebrew labels, `lang` for ICS, cache or limiter changes.
- MCP Apps / ChatGPT widget UI.

## Unresolved questions

- Does the custom `renderer.handler` work with the Nitro Vite integration? (P2 spike; fallback defined.)
- Will MCP traffic share one rate-limit bucket from Vercel's egress IP? (Watch after launch.)

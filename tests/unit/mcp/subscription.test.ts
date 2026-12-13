import { Effect } from "effect";
import { afterEach, expect, test, vi } from "vitest";
import { BASE_URL } from "../../../shared/agent-manifest";
import { apiHeaders, resolveApiBase } from "../../../server/mcp/api-base";
import { buildSubscription } from "../../../server/mcp/subscription-tool";

afterEach(() => vi.unstubAllEnvs());

test("builds an explicit calendar URL that round-trips every filter", () => {
  const { httpsUrl, webcalUrl } = Effect.runSync(
    buildSubscription(
      {
        locations: ["bat-galim", "sea-of-galilee"],
        windEnabled: false,
        waveEnabled: true,
        waveSource: "swell",
        waveHeightMin: 1,
        waveHeightMax: 20,
      },
      BASE_URL,
    ),
  );
  const url = new URL(httpsUrl);
  expect(url.origin + url.pathname).toBe(`${BASE_URL}/api/calendar`);
  expect(url.searchParams.getAll("locations")).toEqual(["bat-galim", "sea-of-galilee"]);
  expect(Object.fromEntries([...url.searchParams].filter(([key]) => key !== "locations"))).toEqual({
    model: "om_icon",
    minSessionHours: "1",
    windEnabled: "false",
    windMin: "14",
    windMax: "35",
    waveEnabled: "true",
    waveSource: "swell",
    waveHeightMin: "1",
    waveHeightMax: "20",
    wavePeriodMin: "0",
  });
  expect(webcalUrl).toBe(httpsUrl.replace("https://", "webcal://"));
});

const request = (url: string) => new Request(url);

test("locally calls the requesting localhost and ignores other hosts", () => {
  vi.stubEnv("VERCEL_ENV", "");
  vi.stubEnv("VERCEL_URL", "");
  expect(resolveApiBase(request("http://localhost:5173/mcp"))).toBe("http://localhost:5173");
  expect(resolveApiBase(request("https://wind-calendar-evil.vercel.app/mcp"))).toBe(BASE_URL);
  expect(resolveApiBase()).toBe(BASE_URL);
});

test("on Vercel trusts only Vercel's env and sends the bypass secret only to itself", () => {
  vi.stubEnv("VERCEL_AUTOMATION_BYPASS_SECRET", "secret");
  vi.stubEnv("VERCEL_ENV", "preview");
  vi.stubEnv("VERCEL_URL", "wind-calendar-abc123.vercel.app");
  const preview = resolveApiBase(request("https://attacker.example/mcp"));
  expect(preview).toBe("https://wind-calendar-abc123.vercel.app");
  expect(apiHeaders(preview)["x-vercel-protection-bypass"]).toBe("secret");
  expect(apiHeaders(BASE_URL)["x-vercel-protection-bypass"]).toBeUndefined();

  vi.stubEnv("VERCEL_ENV", "production");
  expect(resolveApiBase(request("https://attacker.example/mcp"))).toBe(BASE_URL);
});

test("the API base override wins", () => {
  vi.stubEnv("VERCEL_ENV", "production");
  vi.stubEnv("WIND_CALENDAR_API_BASE", "http://127.0.0.1:3000/");
  expect(resolveApiBase(request("https://wind-calendar.vercel.app/mcp"))).toBe(
    "http://127.0.0.1:3000",
  );
});

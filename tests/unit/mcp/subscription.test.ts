import { afterEach, expect, test, vi } from "vitest";
import { BASE_URL } from "../../../shared/agent-manifest";
import { resolveApiBase } from "../../../server/mcp/api-base";
import { buildSubscription } from "../../../server/mcp/subscription-tool";

afterEach(() => vi.unstubAllEnvs());

test("builds an explicit calendar URL that round-trips every filter", () => {
  const { httpsUrl, webcalUrl } = buildSubscription(
    {
      locations: ["bat-galim", "sea-of-galilee"],
      windEnabled: false,
      waveEnabled: true,
      waveSource: "swell",
      waveHeightMin: 1,
      waveHeightMax: 20,
    },
    BASE_URL,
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

test("calls the requesting deployment, honours the override and ignores foreign hosts", () => {
  const request = (url: string) => new Request(url);
  expect(resolveApiBase(request("http://localhost:5173/mcp"))).toBe("http://localhost:5173");
  expect(resolveApiBase(request("https://wind-calendar-git-x-me.vercel.app/mcp"))).toBe(
    "https://wind-calendar-git-x-me.vercel.app",
  );
  expect(resolveApiBase(request("https://evil.example/mcp"))).toBe(BASE_URL);
  expect(resolveApiBase()).toBe(BASE_URL);

  vi.stubEnv("WIND_CALENDAR_API_BASE", "http://127.0.0.1:3000/");
  expect(resolveApiBase(request("https://wind-calendar.vercel.app/mcp"))).toBe(
    "http://127.0.0.1:3000",
  );
});

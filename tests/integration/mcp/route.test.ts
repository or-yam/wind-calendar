import { afterEach, beforeEach, expect, test, vi } from "vitest";
import mcpRoute from "../../../server/routes/mcp";
import { callHandler } from "../../helpers/nitro-mocks";

const realFetch = globalThis.fetch;

function mockApi(response: () => Response) {
  vi.spyOn(globalThis, "fetch").mockImplementation((input, init) =>
    String(input).includes("/api/forecast") ? Promise.resolve(response()) : realFetch(input, init),
  );
}

function captureLogs(): Record<string, unknown>[] {
  const lines: Record<string, unknown>[] = [];
  for (const method of ["info", "error"] as const) {
    vi.spyOn(console, method).mockImplementation((line) => {
      lines.push(JSON.parse(String(line)));
    });
  }
  return lines;
}

const callForecast = () =>
  callHandler(mcpRoute, "/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "get_forecast", arguments: { locations: ["herzliya"] } },
    }),
  });

beforeEach(() => {
  vi.stubEnv("WIND_CALENDAR_API_BASE", "");
  vi.stubEnv("VERCEL_ENV", "");
  vi.stubEnv("VERCEL_URL", "");
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

test.each([
  ["mcp_forecast_unavailable", () => new Response("down", { status: 502 })],
  [
    "mcp_forecast_rate_limited",
    () => new Response("{}", { status: 429, headers: { "retry-after": "9" } }),
  ],
])("logs %s with the /mcp request context", async (event, response) => {
  mockApi(response);
  const logs = captureLogs();
  const result = await callForecast();

  expect(result.statusCode).toBe(200);
  expect(result.headers["content-type"]).toBe("text/event-stream");
  const requestId = result.headers["x-request-id"];
  expect(requestId).toBeTruthy();
  expect(logs.find((line) => line.event === event)).toMatchObject({
    level: "warning",
    endpoint: "/mcp",
    requestId,
  });
  expect(logs.find((line) => line.event === "request_completed")).toMatchObject({
    endpoint: "/mcp",
    status: 200,
  });
});

test("records the transport's status for rejected MCP requests", async () => {
  const logs = captureLogs();
  const result = await callHandler(mcpRoute, "/mcp", { method: "GET" });

  expect(result.statusCode).toBe(405);
  expect(logs.find((line) => line.event === "request_completed")).toMatchObject({ status: 405 });
});

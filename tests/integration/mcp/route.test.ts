import { afterEach, expect, test, vi } from "vitest";
import mcpRoute from "../../../server/routes/mcp";
import { callHandler } from "../../helpers/nitro-mocks";

function captureLogs(): Record<string, unknown>[] {
  const lines: Record<string, unknown>[] = [];
  for (const method of ["info", "error"] as const) {
    vi.spyOn(console, method).mockImplementation((line) => {
      lines.push(JSON.parse(String(line)));
    });
  }
  return lines;
}

afterEach(() => {
  vi.restoreAllMocks();
});

test("records the transport's status for rejected MCP requests", async () => {
  const logs = captureLogs();
  const result = await callHandler(mcpRoute, "/mcp", { method: "GET" });

  expect(result.statusCode).toBe(405);
  expect(logs.find((line) => line.event === "request_completed")).toMatchObject({ status: 405 });
});

import { afterEach, beforeEach, expect, vi } from "vitest";
import { mcpHandler } from "../../../server/mcp/server";

type ToolResult = {
  isError?: boolean;
  content: { type: string; text: string }[];
  structuredContent?: Record<string, any>;
};

export async function callTool(name: string, args: Record<string, unknown>): Promise<ToolResult> {
  const response = await mcpHandler(
    new Request("http://localhost:5173/mcp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: args },
      }),
    }),
  );
  const body = await response.text();
  const data = body.split("\n").find((line) => line.startsWith("data: "));
  const message = JSON.parse(data ? data.slice(6) : body);
  expect(message.error).toBeUndefined();
  return message.result;
}

/** Pins the API base to the request origin and restores mocks after each test. */
export function useMcpTestEnv() {
  beforeEach(() => {
    vi.stubEnv("WIND_CALENDAR_API_BASE", "");
    vi.stubEnv("VERCEL_ENV", "");
    vi.stubEnv("VERCEL_URL", "");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });
}

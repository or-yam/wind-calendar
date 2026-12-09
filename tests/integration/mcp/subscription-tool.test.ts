import { expect, test } from "vitest";
import { callTool, useMcpTestEnv } from "./helpers";

useMcpTestEnv();

test.each([
  [{ windMin: 40 }, "windMin must be less than windMax"],
  [
    { windEnabled: false, waveEnabled: true, waveHeightMin: 3 },
    "waveHeightMin must be less than waveHeightMax",
  ],
])("get_calendar_subscription rejects %o instead of linking a 400", async (filters, message) => {
  const result = await callTool("get_calendar_subscription", {
    locations: ["bat-galim"],
    ...filters,
  });
  expect(result.isError).toBe(true);
  expect(result.content[0]!.text).toBe(`Invalid calendar request: ${message}`);
  expect(result.structuredContent).toBeUndefined();
});

test("get_calendar_subscription returns a URL the API parser accepts", async () => {
  const result = await callTool("get_calendar_subscription", {
    locations: ["bat-galim", "sea-of-galilee"],
    windEnabled: false,
    waveEnabled: true,
    waveHeightMin: 1,
    waveHeightMax: 20,
  });
  expect(result.isError).toBeFalsy();
  expect(result.structuredContent!.httpsUrl).toContain(
    "locations=bat-galim&locations=sea-of-galilee",
  );
});

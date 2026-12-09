import { expect, test } from "vitest";
import { locations } from "../../../shared/agent-manifest";
import { callTool, useMcpTestEnv } from "./helpers";

useMcpTestEnv();

test("list_spots returns every manifest spot with its Hebrew name", async () => {
  const result = await callTool("list_spots", {});
  expect(result.isError).toBeFalsy();
  expect(result.structuredContent!.spots).toEqual(
    locations.map(({ id, label, labelHe, region }) => ({ id, label, labelHe, region })),
  );
  expect(result.content[0]!.text).toContain("ashkelon: Ashkelon / אשקלון (Mediterranean south)");
});

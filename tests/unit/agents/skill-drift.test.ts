import { readFileSync, writeFileSync } from "node:fs";
import { expect, test } from "vitest";
import { renderAgentSkill } from "../../../shared/agent-docs";

test("the committed Wind Calendar skill matches the agent manifest", () => {
  const path = new URL("../../../skills/wind-calendar/SKILL.md", import.meta.url);
  const committed = readFileSync(path, "utf8");
  const rendered = renderAgentSkill(committed);

  if (process.env.UPDATE_AGENT_DOCS === "1") {
    writeFileSync(path, rendered);
    return;
  }

  expect(committed, "Run pnpm agents:generate to update the generated blocks").toBe(rendered);
});

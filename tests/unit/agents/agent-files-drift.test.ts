import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { expect, test } from "vitest";
import { renderAgentSkill } from "../../../shared/agent-docs";
import { getAgentAssets } from "../../../scripts/agent-assets/agent-asset-content";

const root = new URL("../../../", import.meta.url);
const skillUrl = new URL("skills/wind-calendar/SKILL.md", root);

function generatedFiles() {
  const skill = renderAgentSkill(readFileSync(skillUrl, "utf8"));
  const assets = getAgentAssets(Buffer.from(skill)).map(({ path, body }) => ({
    url: new URL(`public/${path}`, root),
    body: body.toString(),
  }));
  return [{ url: skillUrl, body: skill }, ...assets];
}

test("the committed agent files match what the code generates", () => {
  for (const { url, body } of generatedFiles()) {
    if (process.env.UPDATE_AGENT_DOCS === "1") {
      mkdirSync(new URL(".", url), { recursive: true });
      writeFileSync(url, body);
      continue;
    }

    const committed = existsSync(url) ? readFileSync(url, "utf8") : "";
    const file = url.pathname.slice(root.pathname.length);
    expect.soft(committed, `${file} is stale. Run pnpm agents:generate`).toBe(body);
  }
});

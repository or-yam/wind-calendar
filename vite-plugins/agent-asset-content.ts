import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { BASE_URL, locations } from "../shared/agent-manifest.ts";
import type { Asset } from "./agent-assets.ts";
import { openApiDocument } from "./agent-openapi.ts";

const discoveryPath = ".well-known/agent-skills";
const skillName = "wind-calendar";
const skillPath = `${discoveryPath}/${skillName}/SKILL.md`;
const referencePath = "references/subscriptions.md";
const openApiPath = "openapi.json";
const textType = "text/plain; charset=utf-8";
const markdownType = "text/markdown; charset=utf-8";

function renderLlmsTxt(): string {
  const spots = locations.map(({ id, label, labelHe }) => `- \`${id}\` — ${label} (${labelHe})`);

  return `# Wind Calendar

> Wind and wave forecasts and calendar subscriptions for Israeli surf spots.
> תחזיות רוח וגלים ומינויים ליומן עבור חופי גלישה בישראל.

Accept spot names in Hebrew or English and map them to English API IDs.

### Spots

${spots.join("\n")}

## Agent access

- [Forecast and calendar subscription instructions](${BASE_URL}/${skillPath})
- [OpenAPI schema for forecast and calendar requests](${BASE_URL}/${openApiPath})
- [MCP endpoint (Streamable HTTP, no authentication)](${BASE_URL}/mcp)

## Example GET requests

- [Wind forecast for Herzliya at 18–30 knots](${BASE_URL}/api/forecast?locations=herzliya&windMin=18&windMax=30)
- [Bat Galim swell calendar with a one-meter minimum](${BASE_URL}/api/calendar?locations=bat-galim&windEnabled=false&waveEnabled=true&waveSource=swell&waveHeightMin=1)
`;
}

function renderDiscoveryIndex(skill: Buffer): string {
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(skill.toString("utf8"));
  const metadata: unknown = frontmatter ? parse(frontmatter[1]) : null;
  if (
    !metadata ||
    typeof metadata !== "object" ||
    !("description" in metadata) ||
    typeof metadata.description !== "string" ||
    !metadata.description.trim() ||
    metadata.description.length > 1024
  ) {
    throw new Error("Wind Calendar SKILL.md must have a description of 1–1024 characters");
  }

  return formatJson({
    $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
    skills: [
      {
        name: skillName,
        type: "skill-md",
        description: metadata.description,
        url: `/${skillPath}`,
        digest: `sha256:${createHash("sha256").update(skill).digest("hex")}`,
      },
    ],
  });
}

function formatJson(value: object): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

export function getAgentAssets(): Asset[] {
  const skillDir = new URL(`../skills/${skillName}/`, import.meta.url);
  const skill = readFileSync(new URL("SKILL.md", skillDir));
  const reference = readFileSync(new URL(referencePath, skillDir));

  return [
    { path: "llms.txt", contentType: textType, body: renderLlmsTxt() },
    {
      path: "llms-full.txt",
      contentType: textType,
      body: Buffer.concat([skill, Buffer.from("\n"), reference]),
    },
    {
      path: `${discoveryPath}/index.json`,
      contentType: "application/json",
      body: renderDiscoveryIndex(skill),
    },
    { path: skillPath, contentType: markdownType, body: skill },
    {
      path: `${discoveryPath}/${skillName}/${referencePath}`,
      contentType: markdownType,
      body: reference,
    },
    { path: openApiPath, contentType: "application/json", body: formatJson(openApiDocument) },
  ];
}

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { BASE_URL, locations } from "../../shared/agent-manifest.ts";
import { absoluteLinks, skillDescription } from "./agent-markdown.ts";
import { openApiDocument } from "./agent-openapi.ts";

export interface Asset {
  path: string;
  contentType: string;
  body: string | Buffer;
}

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

Accept spot names in Hebrew or English and map them to these English API IDs:

${spots.join("\n")}

## Agent access

- [Forecast and calendar subscription instructions](${BASE_URL}/${skillPath})
- [OpenAPI schema for forecast and calendar requests](${BASE_URL}/${openApiPath})
- [MCP endpoint (Streamable HTTP, no authentication)](${BASE_URL}/mcp)

## Example GET requests

- [Wind forecast for Herzliya at 18–30 knots](${BASE_URL}/api/forecast?locations=herzliya&windMin=18&windMax=30)
- [Bat Galim swell calendar with a one-meter minimum](${BASE_URL}/api/calendar?locations=bat-galim&windEnabled=false&waveEnabled=true&waveSource=swell&waveHeightMin=1&waveHeightMax=20)
`;
}

function renderDiscoveryIndex(skill: Buffer): string {
  const description = skillDescription(skill.toString("utf8"));
  if (!description || description.length > 1024) {
    throw new Error("Wind Calendar SKILL.md must have a description of 1–1024 characters");
  }

  return formatJson({
    $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
    skills: [
      {
        name: skillName,
        type: "skill-md",
        description,
        url: `/${skillPath}`,
        digest: `sha256:${createHash("sha256").update(skill).digest("hex")}`,
      },
    ],
  });
}

function formatJson(value: object): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

const skillDir = new URL(`../../skills/${skillName}/`, import.meta.url);

export function getAgentAssets(skill = readFileSync(new URL("SKILL.md", skillDir))): Asset[] {
  const reference = readFileSync(new URL(referencePath, skillDir));

  return [
    { path: "llms.txt", contentType: textType, body: renderLlmsTxt() },
    {
      path: "llms-full.txt",
      contentType: textType,
      body: Buffer.concat([
        absoluteLinks(skill, skillPath),
        Buffer.from("\n"),
        absoluteLinks(reference, `${discoveryPath}/${skillName}/${referencePath}`),
      ]),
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

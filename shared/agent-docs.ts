import {
  BASE_URL,
  caveats,
  locations,
  models,
  params,
  type AgentParameter,
} from "./agent-manifest.ts";

function renderTable(header: string[], rows: string[][]): string {
  const widths = header.map((label, i) =>
    Math.max(3, label.length, ...rows.map((row) => row[i].length)),
  );
  const divider = widths.map((width) => "-".repeat(width));
  return [header, divider, ...rows]
    .map((row) => `| ${row.map((cell, i) => cell.padEnd(widths[i])).join(" | ")} |`)
    .join("\n");
}

function code(value: string | number | boolean): string {
  return `\`${value}\``;
}

export function renderLocationsTable(): string {
  return renderTable(
    ["ID", "Spot", "Hebrew name", "Region"],
    locations.map(({ id, label, labelHe, region }) => [code(id), label, labelHe, region]),
  );
}

export function renderModelsTable(): string {
  return renderTable(
    ["ID", "Model", "Provider", "Fallback ID"],
    models.map(({ id, name, provider, legacyId }) => [
      code(id),
      name,
      provider === "openmeteo" ? "Open-Meteo" : "Windguru",
      legacyId === undefined ? "—" : code(legacyId),
    ]),
  );
}

function renderBounds({ type, min, max }: AgentParameter): string {
  if (min !== undefined && max !== undefined)
    return `${min}–${max}${type === "list" ? " IDs" : ""}`;
  if (min !== undefined) return `≥ ${min}`;
  if (max !== undefined) return `≤ ${max}`;
  return "—";
}

export function renderParamsTable(): string {
  return renderTable(
    ["Parameter", "Default", "Bounds", "Meaning"],
    params.map((param) => [
      code(param.name),
      param.default === null ? "—" : code(String(param.default)),
      renderBounds(param),
      [param.description, param.httpNote].filter(Boolean).join(" "),
    ]),
  );
}

export function renderAgentSkill(skill: string): string {
  const blocks = {
    service: `Use the public API at ${code(BASE_URL)}. No API key is required.`,
    locations: renderLocationsTable(),
    params: renderParamsTable(),
    models: renderModelsTable(),
    "wind-qualification": [
      `- ${caveats.windOrWaves}`,
      `- ${caveats.windAndWaves}`,
      `- ${caveats.subscriptionOr}`,
    ].join("\n"),
    "overlapping-spots": `- ${caveats.overlappingSpots}`,
    "missing-data": `- ${caveats.missingData}`,
    interpretation: [
      `- ${caveats.emptySessions}`,
      `- ${caveats.forecastSafety}`,
      `- ${caveats.attribution}`,
    ].join("\n"),
  };
  for (const [name, content] of Object.entries(blocks)) {
    const start = `<!-- generated:${name} -->`;
    const end = "<!-- /generated -->";
    const pattern = new RegExp(`^${start}\\n[\\s\\S]*?^${end}$`, "gm");
    if ([...skill.matchAll(pattern)].length !== 1) {
      throw new Error(`Expected one generated skill block named "${name}"`);
    }
    skill = skill.replace(pattern, () => `${start}\n\n${content}\n\n${end}`);
  }
  return skill;
}

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { BASE_URL, locations, models, params } from "../../../shared/agent-manifest";
import { getAgentAssets, skillDescription } from "../../../vite-plugins/agent-asset-content";

const assets = new Map(getAgentAssets().map((asset) => [asset.path, asset]));
const discoveryPath = ".well-known/agent-skills/index.json";
const skillPath = ".well-known/agent-skills/wind-calendar/SKILL.md";
const skillDir = new URL("../../../skills/wind-calendar/", import.meta.url);

function assetAt(path: string) {
  const asset = assets.get(path);
  if (!asset) throw new Error(`Agent asset missing: ${path}`);
  return asset;
}

test("discovery verifies the served skill and its relative subscription reference", () => {
  const skill = assetAt(skillPath);
  const referenceUrl = new URL("references/subscriptions.md", `${BASE_URL}/${skill.path}`);
  const reference = assetAt(referenceUrl.pathname.slice(1));
  const index = assetAt(discoveryPath);
  const description = skillDescription(skill.body.toString());

  expect(skill.body).toEqual(readFileSync(new URL("SKILL.md", skillDir)));
  expect(reference.body).toEqual(readFileSync(new URL("references/subscriptions.md", skillDir)));
  expect(skill.body.toString()).toContain("(references/subscriptions.md)");
  expect(skill.contentType).toBe("text/markdown; charset=utf-8");
  expect(reference.contentType).toBe(skill.contentType);
  expect(index.contentType).toBe("application/json");
  expect(description).toMatch(/^Wind and wave forecasts for Israeli .+ calendar\.$/);
  expect(JSON.parse(index.body.toString())).toEqual({
    $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
    skills: [
      {
        name: "wind-calendar",
        type: "skill-md",
        description,
        url: `/${skill.path}`,
        digest: `sha256:${createHash("sha256").update(skill.body).digest("hex")}`,
      },
    ],
  });
  expect(assetAt("llms-full.txt").body.toString()).toBe(
    `${skill.body.toString()}\n${reference.body.toString()}`,
  );
});

test("llms.txt lists every spot in Hebrew and English", () => {
  const llms = assetAt("llms.txt").body.toString();
  expect(llms).toMatch(/^# Wind Calendar\n\n> /);
  for (const { id, label, labelHe } of locations) {
    expect(llms).toContain(`- \`${id}\` — ${label} (${labelHe})`);
  }
});

test.each([
  ["/api/forecast", "application/json"],
  ["/api/calendar", "text/calendar"],
])("OpenAPI describes %s with manifest parameters and response codes", (path, mediaType) => {
  const locationIds = locations.map(({ id }) => id);
  const modelIds = models.map(({ id }) => id);
  const api = JSON.parse(assetAt("openapi.json").body.toString()) as {
    openapi: string;
    servers: { url: string }[];
    paths: Record<string, { get: { parameters: { name: string }[]; responses: object } }>;
  };
  const operation = api.paths[path].get;

  expect(api.openapi).toMatch(/^3\.1\./);
  expect(api.servers).toEqual([{ url: BASE_URL }]);
  expect(operation.parameters.map(({ name }) => name)).toEqual(params.map(({ name }) => name));
  expect(operation.parameters).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        name: "locations",
        in: "query",
        style: "form",
        explode: false,
        schema: expect.objectContaining({ items: { type: "string", enum: locationIds } }),
      }),
      expect.objectContaining({
        name: "location",
        schema: { type: "string", enum: locationIds },
      }),
      expect.objectContaining({
        name: "model",
        schema: expect.objectContaining({ enum: modelIds }),
      }),
    ]),
  );
  expect(operation.responses).toMatchObject({
    "200": { content: { [mediaType]: { schema: expect.any(Object) } } },
    "400": { description: expect.any(String) },
    "429": { headers: { "Retry-After": { schema: { type: "integer" } } } },
    "5XX": { description: expect.any(String) },
  });
});

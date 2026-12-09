import { BASE_URL } from "../../shared/base-url.ts";

/** The one-line `description:` from SKILL.md frontmatter. */
export function skillDescription(skill: string): string | undefined {
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(skill)?.[1];
  return frontmatter && /^description: (.+)$/m.exec(frontmatter)?.[1].trim();
}

/** Resolve a served markdown file's relative links to absolute URLs. */
export function absoluteLinks(markdown: Buffer, servedPath: string): Buffer {
  const base = `${BASE_URL}/${servedPath}`;
  const text = markdown
    .toString("utf8")
    .replace(/\]\((?![a-z]+:|#)([^)\s]+)\)/gi, (_, href: string) => `](${new URL(href, base)})`);
  return Buffer.from(text);
}

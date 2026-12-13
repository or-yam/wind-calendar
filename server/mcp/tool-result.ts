import type { TextContent } from "@modelcontextprotocol/server";

export function text(value: string): TextContent {
  return { type: "text", text: value };
}

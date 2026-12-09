import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import i18n, { applyDocumentLocale } from "../../../src/i18n";
import { AiAssistants, MCP_URL } from "../../../src/components/AiAssistants";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const writeText = vi.fn<() => Promise<void>>();

describe("AiAssistants", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    writeText.mockReset();
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    act(() => root.unmount());
    container.remove();
    await i18n.changeLanguage("en");
    applyDocumentLocale("en");
  });

  it("shows the MCP URL, connector steps and llms.txt link", async () => {
    await act(async () => root.render(createElement(AiAssistants)));

    expect(MCP_URL).toBe("https://wind-calendar.vercel.app/mcp");
    expect(container.querySelector("h2")?.textContent).toBe("Use with AI assistants");
    expect(container.querySelector('code[dir="ltr"]')?.textContent).toBe(MCP_URL);
    const summaries = [...container.querySelectorAll("summary")].map((s) => s.textContent);
    expect(summaries).toEqual(["Add to Claude", "Add to ChatGPT"]);
    expect(container.querySelector('a[href="/llms.txt"]')?.textContent).toBe("llms.txt");
  });

  it("copies the MCP URL and announces it", async () => {
    writeText.mockResolvedValue();
    await act(async () => root.render(createElement(AiAssistants)));

    await act(async () => {
      container
        .querySelector<HTMLButtonElement>('button[aria-label="Copy MCP server URL"]')!
        .click();
      await Promise.resolve();
    });

    expect(writeText).toHaveBeenCalledWith(MCP_URL);
    expect(container.querySelector('[role="status"]')?.textContent).toBe("MCP server URL copied");
  });

  it("renders Hebrew copy while keeping the URL left-to-right", async () => {
    await act(async () => {
      await i18n.changeLanguage("he");
      applyDocumentLocale("he");
    });
    await act(async () => root.render(createElement(AiAssistants)));

    expect(document.documentElement.dir).toBe("rtl");
    expect(container.querySelector("h2")?.textContent).toBe("שימוש עם עוזרי AI");
    expect(container.querySelector("summary")?.textContent).toBe("הוספה ל-Claude");
    expect(container.querySelector("code")?.getAttribute("dir")).toBe("ltr");
    expect(container.querySelector('a[href="/llms.txt"]')?.getAttribute("dir")).toBe("ltr");
    const labels = [...container.querySelectorAll("details bdi[dir='ltr']")].map(
      (b) => b.textContent,
    );
    expect(labels).toContain("Add custom connector");
    expect(labels).toContain("No authentication");
  });
});

import { Copy } from "lucide-react";
import { Trans, useTranslation } from "react-i18next";
import { BASE_URL } from "@shared/agent-manifest";
import { useCopyToClipboard } from "../hooks/useCopyToClipboard";
import { cn } from "../lib/utils";

export const MCP_URL = `${BASE_URL}/mcp`;

const assistants = [
  { name: "Claude", steps: "aiClaudeSteps" },
  { name: "ChatGPT", steps: "aiChatGptSteps" },
] as const;

const linkClass = "underline underline-offset-2 transition-colors hover:text-primary";

export function AiAssistants() {
  const { t } = useTranslation();
  const { copyState, copy } = useCopyToClipboard();
  const copyMessage = { idle: "", success: t("mcpUrlCopied"), error: t("mcpCopyFailed") }[
    copyState
  ];

  return (
    <section className="night-section" aria-labelledby="ai-assistants-heading">
      <div className="content-wrap grid gap-4 md:grid-cols-[minmax(0,1fr)_2fr] md:items-start">
        <h2 id="ai-assistants-heading" className="text-xl font-bold">
          {t("aiAssistantsTitle")}
        </h2>
        <div className="flex min-w-0 flex-col gap-3 text-sm text-foreground/80">
          <p>{t("aiAssistantsBody")}</p>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <code
              dir="ltr"
              className="min-w-0 break-all rounded-sm border-2 border-[#52716e] bg-card px-2 py-1 font-mono text-foreground"
            >
              {MCP_URL}
            </code>
            <button
              type="button"
              onClick={() => copy(MCP_URL)}
              aria-label={t("copyMcpUrl")}
              title={t("copyMcpUrl")}
              className="inline-flex min-h-9 shrink-0 items-center gap-1 text-foreground underline underline-offset-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <Copy size={14} aria-hidden="true" />
              {t("copyUrl")}
            </button>
          </div>
          <p
            role="status"
            aria-live="polite"
            className={cn(
              "min-h-4 text-xs font-semibold",
              copyState === "error" ? "text-red-400" : "text-secondary",
            )}
          >
            {copyMessage}
          </p>
          {assistants.map(({ name, steps }) => (
            <details key={name} className="group">
              <summary className="cursor-pointer font-semibold text-foreground">
                {t("aiAddTo", { name })}
              </summary>
              <p className="mt-2 ps-4 leading-relaxed">
                <Trans
                  i18nKey={steps}
                  components={{
                    ui: (
                      <bdi dir="ltr" className="font-semibold whitespace-nowrap text-foreground" />
                    ),
                  }}
                />
              </p>
            </details>
          ))}
          <p>
            {t("aiDocsLead")}{" "}
            <a dir="ltr" href="/llms.txt" className={linkClass}>
              llms.txt
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}

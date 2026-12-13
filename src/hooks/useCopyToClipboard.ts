import { useEffect, useRef, useState } from "react";

export type CopyState = "idle" | "success" | "error";

const RESET_MS = 2000;

export function useCopyToClipboard() {
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const timeoutRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  async function copy(text: string) {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    try {
      await navigator.clipboard.writeText(text);
      setCopyState("success");
    } catch (err) {
      console.error("Failed to copy:", err);
      setCopyState("error");
    }
    timeoutRef.current = window.setTimeout(() => setCopyState("idle"), RESET_MS);
  }

  return { copyState, copy };
}

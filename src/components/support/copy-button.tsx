"use client";

import { useState } from "react";

export function CopyButton({ text, label = "Copiar" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          /* sem permissão de clipboard: o texto continua visível para copiar à mão */
        }
      }}
      className="rounded-lg border border-line-strong px-3 py-1.5 text-xs font-semibold text-muted hover:border-yellow hover:text-yellow"
      aria-live="polite"
    >
      {copied ? "Copiado!" : label}
    </button>
  );
}

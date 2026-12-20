"use client";

import type { ReactNode } from "react";
import { HelpCircle } from "lucide-react";

export function Tooltip({
  content,
  children,
}: {
  content: string;
  children?: ReactNode;
}) {
  return (
    <span className="group relative inline-flex items-center">
      {children ?? (
        <HelpCircle
          className="h-3.5 w-3.5 cursor-help text-muted-foreground transition hover:text-foreground"
          aria-label={content}
        />
      )}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 w-56 -translate-x-1/2 rounded-lg border border-border bg-surface-raised px-2.5 py-1.5 text-[11px] leading-snug text-foreground opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100"
      >
        {content}
      </span>
    </span>
  );
}

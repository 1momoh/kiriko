import type { ReactNode } from "react";

interface TermTooltipProps {
  term?: string;
  explanation: string;
  children?: ReactNode;
}

/**
 * Plain-English tooltip for technical terms in the below-the-fold details ledger.
 * Uses native `title` for universal accessibility and a CSS hover/focus popover.
 */
export function TermTooltip({ term, explanation, children }: TermTooltipProps) {
  return (
    <span
      className="term-tip"
      tabIndex={0}
      title={explanation}
      data-tooltip={explanation}
      aria-label={`${term ?? ""} (${explanation})`.trim()}
    >
      {children ?? term}
    </span>
  );
}

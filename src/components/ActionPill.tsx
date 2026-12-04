import type { ReactNode } from "react";

interface ActionPillProps {
  verb: string;
  text: ReactNode;
  icon?: string;
  keyHint?: string;
  tone?: "plain" | "main" | "danger";
  disabled?: boolean;
  disabledReason?: string;
  label?: string;
  onClick?: () => void;
  size?: "md" | "sm";
  pressed?: boolean;
}

/**
 * One action as one plain sentence: [Verb] rest of the sentence (icon) ... key.
 * Disabled actions stay in place, faded, and say why.
 */
export function ActionPill({
  verb,
  text,
  icon,
  keyHint,
  tone = "plain",
  disabled = false,
  disabledReason,
  label,
  onClick,
  size = "md",
  pressed,
}: ActionPillProps) {
  return (
    <button
      type="button"
      className={`act-pill act-pill--${tone} act-pill--${size}`}
      disabled={disabled}
      aria-label={label}
      aria-pressed={pressed}
      onClick={(e) => {
        e.currentTarget.blur();
        onClick?.();
      }}
    >
      <span className="act-verb">{verb}</span>
      <span className="act-text">
        {disabled && disabledReason ? disabledReason : text}
        {icon && !(disabled && disabledReason) && (
          <img src={icon} alt="" className="act-icon" width={22} height={22} />
        )}
      </span>
      {keyHint && <kbd className="act-key">{keyHint}</kbd>}
    </button>
  );
}

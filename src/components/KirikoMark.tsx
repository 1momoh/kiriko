interface KirikoMarkProps {
  size?: number;
}

/**
 * Inline SVG placeholder for the Kiriko upside-down K mark
 * (thick top bar + two downward legs splitting from one joint, #5280E8)
 * until final Codex logo assets are copied into public/.
 */
export function KirikoMark({ size = 34 }: KirikoMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="kiriko-mark"
    >
      <rect x="6" y="10" width="52" height="10" rx="1.5" fill="#5280E8" />
      <circle cx="32" cy="24" r="4" fill="#5280E8" />
      <path
        d="M32 24 L14 54 M32 24 L50 54"
        stroke="#5280E8"
        strokeWidth="7.5"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
}

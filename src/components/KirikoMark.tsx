interface KirikoMarkProps {
  size?: number;
}

/** Official Kiriko mark: option B, a rounded line and joint. */
export function KirikoMark({ size = 34 }: KirikoMarkProps) {
  const height = Math.round((size * 122) / 144);
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 144 122"
      fill="none"
      aria-hidden="true"
      className="kiriko-mark"
    >
      <path
        d="M14 24H130M72 24V47L28 101M72 47L116 101"
        stroke="#5280E8"
        strokeWidth="15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

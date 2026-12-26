/** Aurum geometric bullion mark — crisp institutional monogram. */
export default function Logo({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect
        x="1.5"
        y="1.5"
        width="21"
        height="21"
        rx="3"
        stroke="var(--accent)"
        strokeWidth="1.5"
      />
      <path
        d="M7 16.5L12 6.5L17 16.5"
        stroke="var(--ink)"
        strokeWidth="1.75"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <path d="M9.1 13.5H14.9" stroke="var(--accent)" strokeWidth="1.75" strokeLinecap="square" />
    </svg>
  );
}

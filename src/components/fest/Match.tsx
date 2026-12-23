const Defs = ({ id }: { id: string }) => (
  <defs>
    <linearGradient id={`${id}-stick`} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#F3DDB0" /><stop offset=".55" stopColor="#E2C48D" /><stop offset="1" stopColor="#A98A56" />
    </linearGradient>
    <radialGradient id={`${id}-head`} cx=".35" cy=".3" r=".8">
      <stop offset="0" stopColor="#FF8A6B" /><stop offset=".45" stopColor="#E5342B" /><stop offset="1" stopColor="#7E1512" />
    </radialGradient>
  </defs>
);

/** Teardrop flame, drawn with its base at the origin. */
const Flame = ({ transform }: { transform: string }) => (
  <g transform={transform}>
    <g className="match-flame">
      <path d="M0 6 C-19 4 -20 -16 -9 -28 C-6 -22 -3 -21 -2 -24 C-1 -34 2 -42 6 -48 C8 -34 20 -26 18 -10 C17 0 10 6 0 6Z" fill="#FF7A2F" />
      <path d="M0 3 C-11 2 -12 -10 -5 -18 C-3 -14 0 -14 1 -18 C3 -24 4 -26 6 -30 C7 -20 13 -16 11 -7 C10 0 6 3 0 3Z" fill="#FFD27A" />
    </g>
  </g>
);

/** An upright match. `lit` puts a flame on it. */
export const Match = ({ className = "", lit = false }: { className?: string; lit?: boolean }) => (
  <svg viewBox="0 0 20 200" className={className} aria-hidden="true" style={{ overflow: "visible" }}>
    <Defs id="m" />
    <rect x="6" y="26" width="8" height="172" rx="1" fill="url(#m-stick)" />
    <ellipse cx="10" cy="20" rx="7.5" ry="13" fill="url(#m-head)" />
    {lit && <Flame transform="translate(10 22) scale(.8)" />}
  </svg>
);

/** The match you drag along the striker. Lies flat, head to the right. */
export const FlatMatch = ({ className = "", lit = false }: { className?: string; lit?: boolean }) => (
  <svg viewBox="0 0 260 24" className={className} aria-hidden="true" style={{ overflow: "visible" }}>
    <Defs id="f" />
    <g transform="translate(260 0) rotate(90)">
      <rect x="8" y="34" width="8" height="224" rx="1" fill="url(#f-stick)" />
      <ellipse cx="12" cy="20" rx="10" ry="18" fill="url(#f-head)" />
    </g>
    {lit && <Flame transform="translate(240 14) scale(1.5)" />}
  </svg>
);

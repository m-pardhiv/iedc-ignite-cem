import type { ReactNode } from "react";
import type { EmblemName } from "@/lib/festData";

const star = Array.from({ length: 16 }, (_, i) => {
  const r = i % 2 ? 26 : 54, a = (Math.PI * i) / 8 - Math.PI / 2;
  return `${(60 + r * Math.cos(a)).toFixed(1)},${(60 + r * Math.sin(a)).toFixed(1)}`;
}).join(" ");

/** Two-tone label pictures: `a` is the main shape, `b` the detail, `c` the label behind. */
const drawings: Record<EmblemName, (a: string, b: string, c: string) => ReactNode> = {
  bolt: (a, b) => <><polygon points="72,4 22,68 55,68 42,116 100,46 66,46 84,4" fill={a} /><polygon points="72,4 22,68 55,68 66,46" fill={b} /></>,
  star: (a, b) => <><polygon points={star} fill={a} /><circle cx="60" cy="60" r="15" fill={b} /></>,
  target: (a, b, c) => <><circle cx="60" cy="60" r="52" fill={a} /><circle cx="60" cy="60" r="36" fill={c} /><circle cx="60" cy="60" r="19" fill={b} /></>,
  cup: (a, b) => (
    <>
      <path d="M32 24 H12 C12 48 22 58 40 60 M88 24 h20 C108 48 98 58 80 60" fill="none" stroke={a} strokeWidth="7" />
      <path d="M28 10 H92 V42 C92 65 77 78 60 78 S28 65 28 42Z" fill={a} />
      <rect x="54" y="76" width="12" height="20" fill={a} /><rect x="32" y="96" width="56" height="14" rx="3" fill={b} />
    </>
  ),
  bulb: (a, b, c) => (
    <>
      <path d="M60 6 C35 6 18 24 18 46 C18 65 33 71 40 86 H80 C87 71 102 65 102 46 C102 24 85 6 60 6Z" fill={a} />
      <path d="M46 48 L56 60 V86 M74 48 L64 60 V86" fill="none" stroke={c} strokeWidth="4" />
      <rect x="40" y="91" width="40" height="8" rx="4" fill={b} /><rect x="46" y="104" width="28" height="8" rx="4" fill={b} />
    </>
  ),
  rocket: (a, b, c) => (
    <>
      <path d="M38 60 L16 84 V104 L42 88 M82 60 L104 84 V104 L78 88" fill={b} />
      <path d="M60 4 C83 24 87 56 80 90 H40 C33 56 37 24 60 4Z" fill={a} />
      <circle cx="60" cy="46" r="11" fill={c} /><path d="M49 95 L60 118 L71 95Z" fill={b} />
    </>
  ),
};

const Emblem = ({ name, colors, className }: { name: EmblemName; colors: [string, string, string]; className?: string }) => (
  <svg viewBox="0 0 120 120" className={className} aria-hidden="true" strokeLinejoin="round" strokeLinecap="round">
    {drawings[name](...colors)}
  </svg>
);

export default Emblem;

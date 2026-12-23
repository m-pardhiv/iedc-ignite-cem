import { useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "framer-motion";

/**
 * A fuse that runs the length of whatever is inside it and burns down as you
 * scroll, ending in the middle. Anything marked data-fuse is a charge: `onReach` says how many have
 * caught so far.
 */
const Fuse = ({ children, onReach }: { children: ReactNode; onReach: (count: number) => void }) => {
  const box = useRef<HTMLDivElement>(null);
  const rope = useRef<SVGPathElement>(null), ash = useRef<SVGPathElement>(null), glow = useRef<SVGPathElement>(null);
  const spark = useRef<SVGGElement>(null);
  const [shape, setShape] = useState({ d: "", w: 0, h: 0 });
  const reduced = useReducedMotion();
  const reach = useRef(onReach);
  reach.current = onReach;

  // Draw the rope to fit: down the middle on wide screens, down the left edge on phones.
  useEffect(() => {
    const el = box.current!;
    const measure = () => {
      const w = el.clientWidth, h = el.clientHeight, wide = w >= 1024;
      const x = wide ? w / 2 : 26, swing = wide ? 20 : 6;
      const run = wide ? h : h - 130; // on phones the last stretch swings over to the middle
      const n = Math.max(2, Math.round(run / 170));
      let d = `M${x} 0`;
      for (let i = 0; i < n; i++) {
        const y0 = (i * run) / n, y1 = ((i + 1) * run) / n, s = (i % 2 ? -1 : 1) * swing;
        d += ` C${x + s} ${y0 + (y1 - y0) * 0.35} ${x + s} ${y0 + (y1 - y0) * 0.65} ${x} ${y1}`;
      }
      if (!wide) d += ` C${x} ${run + 74} ${w / 2} ${run + 56} ${w / 2} ${h}`;
      setShape((old) => (old.d === d ? old : { d, w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = box.current!, path = rope.current;
    if (!path || !shape.d) return;
    const length = path.getTotalLength();
    // Length along the rope for a given height, sampled once.
    const table = Array.from({ length: Math.ceil(shape.h / 12) + 1 }, () => 0);
    let l = 0;
    table.forEach((_, i) => {
      const y = Math.min(shape.h, i * 12);
      while (l < length && path.getPointAtLength(l).y < y) l += 6;
      table[i] = Math.min(l, length);
    });
    const charges = [...el.querySelectorAll<HTMLElement>("[data-fuse]")].map((c) => c.getBoundingClientRect().top - el.getBoundingClientRect().top + c.offsetHeight / 2);
    let lit = -1;
    const burnTo = (y: number) => {
      const i = Math.min(table.length - 1, Math.floor(y / 12)), a = table[i], b = table[Math.min(table.length - 1, i + 1)];
      const at = a + (b - a) * ((y % 12) / 12);
      ash.current!.style.strokeDasharray = `${at} ${length + 10}`;
      glow.current!.style.strokeDasharray = `${Math.min(46, at)} ${length + 50}`;
      glow.current!.style.strokeDashoffset = `${-Math.max(0, at - 46)}`;
      const p = path.getPointAtLength(at);
      spark.current!.setAttribute("transform", `translate(${p.x} ${p.y})`);
      const count = charges.filter((c) => y >= c - 6).length;
      if (count !== lit) reach.current((lit = count));
    };
    if (reduced) { burnTo(shape.h); return; }
    let y = 0, raf = 0;
    const frame = () => {
      const target = Math.max(0, Math.min(shape.h, innerHeight * 0.58 - el.getBoundingClientRect().top));
      const next = Math.abs(target - y) < 0.3 ? target : y + (target - y) * 0.16;
      if (next !== y || lit < 0) burnTo((y = next));
      raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) raf = requestAnimationFrame(frame);
    }, { rootMargin: "30%" });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [shape, reduced]);

  return (
    <div ref={box} className="relative">
      <svg className="pointer-events-none absolute inset-0 overflow-visible" width={shape.w} height={shape.h} fill="none" strokeLinecap="round" aria-hidden="true">
        <defs>
          <radialGradient id="fuse-glow"><stop offset="0" stopColor="#FFE2A8" /><stop offset=".25" stopColor="#FF9A3D" stopOpacity=".75" /><stop offset="1" stopColor="#FF7A2F" stopOpacity="0" /></radialGradient>
        </defs>
        <path ref={rope} d={shape.d} stroke="#C9B68C" strokeWidth="5" />
        <path d={shape.d} stroke="#8F7B50" strokeWidth="5" strokeDasharray="2 7" strokeLinecap="butt" />
        <path ref={ash} d={shape.d} stroke="#0E3A47" strokeWidth="6.5" strokeDasharray="0 99999" strokeLinecap="butt" />
        <path ref={glow} d={shape.d} stroke="#FF7A2F" strokeWidth="5" strokeDasharray="0 99999" />
        <g ref={spark} style={{ opacity: reduced ? 0 : 1 }}>
          <circle r="62" fill="url(#fuse-glow)" opacity=".8" />
          <g className="fuse-spark" stroke="#FFD27A" strokeWidth="2.4">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
              const a = (i * Math.PI) / 4 + 0.3, r = i % 2 ? 24 : 16;
              return <path key={i} d={`M${Math.cos(a) * 7} ${Math.sin(a) * 7} L${Math.cos(a) * r} ${Math.sin(a) * r}`} />;
            })}
          </g>
          <circle r="6" fill="#FFF6DF" />
        </g>
      </svg>
      {children}
    </div>
  );
};

export default Fuse;

import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { useOnScreen } from "@/lib/useOnScreen";

/** Embers drifting up behind a dark section. They shy away from the pointer. */
const EmberField = ({ count = 26 }: { count?: number }) => {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const on = useOnScreen(box);

  useEffect(() => {
    const el = canvas.current, g = el?.getContext("2d");
    if (!el || !g || !on || reduced) return;
    const dpr = Math.min(devicePixelRatio, 1.5);
    let w = 0, h = 0, raf = 0, last = performance.now();
    const size = () => {
      w = el.clientWidth;
      h = el.clientHeight;
      el.width = w * dpr;
      el.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);
    const pointer = { x: -999, y: -999 };
    const track = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
    };
    window.addEventListener("pointermove", track, { passive: true });
    const embers = Array.from({ length: w < 640 ? Math.ceil(count / 2) : count }, () => ({
      x: Math.random() * w, y: Math.random() * h, r: 0.8 + Math.random() * 1.7, v: 9 + Math.random() * 20, p: Math.random() * 6.28, push: 0,
    }));
    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      g.clearRect(0, 0, w, h);
      for (const e of embers) {
        e.y -= e.v * dt;
        e.p += dt;
        const dx = e.x - pointer.x, dy = e.y - pointer.y, d = Math.hypot(dx, dy);
        e.push += ((d < 110 ? (dx / (d || 1)) * 90 : 0) - e.push) * dt * 3;
        e.x += (Math.sin(e.p * 0.9) * 9 + e.push) * dt;
        if (e.y < -6) { e.y = h + 6; e.x = Math.random() * w; }
        // Fade in at the foot and out at the top, with a slow flicker.
        g.globalAlpha = Math.max(0, Math.sin((e.y / h) * Math.PI)) * (0.5 + 0.3 * Math.sin(e.p * 3));
        g.fillStyle = "#FF9A3D";
        g.beginPath();
        g.arc(e.x, e.y, e.r, 0, 6.2832);
        g.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", track);
    };
  }, [on, reduced, count]);

  return <div ref={box} className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true"><canvas ref={canvas} className="h-full w-full" /></div>;
};

export default EmberField;

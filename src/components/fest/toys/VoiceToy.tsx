import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { useOnScreen } from "@/lib/useOnScreen";

/** A voice you can raise: the wave swells wherever you move across it. */
const VoiceToy = () => {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const on = useOnScreen(box);
  const reduced = useReducedMotion();
  useEffect(() => {
    const el = canvas.current, g = el?.getContext("2d");
    if (!el || !g || !on) return;
    const dpr = Math.min(devicePixelRatio, 2);
    let w = 0, h = 0, raf = 0;
    const size = () => {
      w = el.clientWidth;
      h = el.clientHeight;
      el.width = w * dpr;
      el.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const N = 41, loud = new Float32Array(N);
    const hit = { x: -1, power: 0 };
    let lastX = 0;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      hit.x = (e.clientX - r.left) / r.width;
      hit.power = Math.min(1, hit.power + Math.abs(e.clientX - lastX) / 90 + 0.05);
      lastX = e.clientX;
      if (reduced) draw(0);
    };
    const draw = (now: number) => {
      const t = now / 1000, gap = w / N, bar = Math.min(8, gap * 0.56);
      hit.power *= 0.972;
      // Left alone, a quieter voice wanders along the wave by itself.
      const at = 0.5 + 0.36 * Math.sin(t * 0.7), hum = (1 - Math.min(1, hit.power * 3)) * (0.42 + 0.16 * Math.sin(t * 1.9));
      g.clearRect(0, 0, w, h);
      for (let i = 0; i < N; i++) {
        const u = (i + 0.5) / N;
        const idle = 0.12 + 0.1 * Math.abs(Math.sin(t * 1.4 + i * 0.42)) * Math.sin(u * Math.PI);
        const swell = hit.power * Math.exp(-((u - hit.x) ** 2) * 26) * (0.62 + 0.38 * Math.sin(t * 13 + i * 1.7));
        const drift = hum * Math.exp(-((u - at) ** 2) * 34) * (0.7 + 0.3 * Math.sin(t * 7 + i * 1.7));
        loud[i] += (Math.min(1, idle + swell + drift) - loud[i]) * (reduced ? 1 : 0.22);
        const tall = Math.max(bar, loud[i] * h * 0.92);
        g.fillStyle = loud[i] > 0.5 ? "#FF7A2F" : loud[i] > 0.27 ? "#FFB347" : "#5F98A6";
        g.beginPath();
        g.roundRect(i * gap + (gap - bar) / 2, (h - tall) / 2, bar, tall, bar / 2);
        g.fill();
      }
      if (!reduced) raf = requestAnimationFrame(draw);
    };
    // With reduced motion the wave holds still and only answers the pointer.
    const ro = new ResizeObserver(() => { size(); if (reduced) draw(0); });
    ro.observe(el);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerdown", move);
    size();
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", move);
    };
  }, [on, reduced]);
  return (
    <div ref={box}>
      <canvas ref={canvas} className="h-[230px] w-full touch-pan-y" aria-hidden="true" />
      <p className="mt-4 text-[0.9375rem] text-white/80">Sweep across the wave to raise your voice.</p>
    </div>
  );
};

export default VoiceToy;

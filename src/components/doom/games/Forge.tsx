import { useEffect, useRef, useState } from "react";
import { Hammer } from "lucide-react";
import mask from "@/assets/doom/mask.webp";
import { useOnScreen } from "@/lib/useOnScreen";

const BLOWS = 5;

/** Forge a mask of your own: strike when the mark is over the white heat. Five blows. */
const Forge = () => {
  const box = useRef<HTMLDivElement>(null), bar = useRef<HTMLDivElement>(null), mark = useRef<HTMLSpanElement>(null), hammer = useRef<SVGSVGElement>(null), sparks = useRef<HTMLCanvasElement>(null);
  const on = useOnScreen(box);
  const [hits, setHits] = useState<number[]>([]), [word, setWord] = useState("");
  const at = useRef({ x: 0, t: 0, still: 0 }), bits = useRef<{ x: number; y: number; vx: number; vy: number; life: number }[]>([]);
  const done = hits.length === BLOWS, total = Math.round(hits.reduce((s, n) => s + n, 0) / BLOWS);
  const doneRef = useRef(done);
  doneRef.current = done;
  const blows = useRef(0);
  blows.current = hits.length;

  useEffect(() => {
    const el = sparks.current!, ctx = el.getContext("2d");
    if (!on || !ctx) return;
    let raf = 0, last = performance.now();
    const w = (el.width = el.clientWidth), h = (el.height = el.clientHeight);
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05), s = at.current;
      last = now;
      if (s.still > 0) s.still -= dt;
      else if (!doneRef.current) s.t += dt * (1.9 + blows.current * 0.42);
      s.x = 0.5 + 0.5 * Math.sin(s.t);
      mark.current!.style.transform = `translateX(${s.x * bar.current!.clientWidth}px)`;
      ctx.clearRect(0, 0, w, h);
      bits.current = bits.current.filter((b) => {
        b.life -= dt * 1.7; b.vy += 700 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.life <= 0) return false;
        ctx.strokeStyle = b.life > 0.55 ? "#ffe2a0" : "#ff7a2f";
        ctx.lineWidth = 2.2 * b.life + 0.4;
        ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.03, b.y - b.vy * 0.03); ctx.stroke();
        return true;
      });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [on]);

  const strike = () => {
    if (done) { setHits([]); setWord(""); at.current.t = Math.random() * 6; return; }
    if (at.current.still > 0) return;
    const good = Math.round(100 * Math.max(0, 1 - Math.abs(at.current.x - 0.5) / 0.42) ** 0.85);
    at.current.still = 0.42;
    const el = hammer.current!;
    el.classList.remove("is-down");
    void el.getBoundingClientRect();
    el.classList.add("is-down");
    window.setTimeout(() => {
      const c = sparks.current;
      if (c) for (let i = 0; i < 10 + good * 0.4; i++) { const a = -Math.PI * Math.random(), v = 120 + Math.random() * (160 + good * 3); bits.current.push({ x: c.width * 0.42, y: c.height * 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.6 + Math.random() * 0.4 }); }
      setHits((h) => [...h, good]);
      setWord(good > 92 ? "Perfect blow" : good > 70 ? "Good blow" : good > 35 ? "A bit off" : "Too cold");
    }, 165);
  };

  const shaped = hits.length / BLOWS;
  const grade = total > 90 ? "Fit for a tyrant" : total > 72 ? "A proper mask" : total > 45 ? "It'll do, in the dark" : "Mostly scrap";
  return (
    <div ref={box} className="plate p-6 sm:p-7">
      <h3 className="text-xl">Forge a mask</h3>
      <p className="mt-1.5 text-[0.9375rem] leading-snug text-white/85">Strike when the mark crosses the white heat. Five blows, and it gets faster.</p>
      <div className="relative mt-9 h-[190px]" aria-hidden="true">
        <svg viewBox="0 0 300 190" className="absolute inset-0 h-full w-full">
          <defs><linearGradient id="anvil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#75827e" /><stop offset=".14" stopColor="#3a4644" /><stop offset="1" stopColor="#141c1d" /></linearGradient></defs>
          <path d="M22 122h232l24 6-22 16c-20 10-52 10-60 18-4 5-3 10 6 18H88c10-8 12-14 6-19-12-9-54-6-72-39z" fill="url(#anvil)" />
        </svg>
        {/* Soft and glowing at first. Every blow brings out more of the iron. */}
        <div className="absolute left-[42%] top-[4px] h-[122px] w-[132px] -translate-x-1/2" style={{ filter: `drop-shadow(0 0 ${26 - shaped * 20}px rgb(255 100 25 / ${0.95 - shaped * 0.6}))` }}>
          <img src={mask} alt="" className="absolute inset-0 h-full w-full object-contain" style={{ opacity: 0.15 + shaped * 0.85 }} />
          <span className="absolute inset-0 transition-opacity duration-500" style={{ opacity: 1 - shaped * 0.98, background: "linear-gradient(#ffd98a, #ff8a2c 55%, #e2430f)", WebkitMask: `url(${mask}) center / contain no-repeat`, mask: `url(${mask}) center / contain no-repeat` }} />
        </div>
        <svg ref={hammer} viewBox="0 0 150 120" className="hammer absolute -top-4 left-[44%] w-[46%]">
          <path d="M52 40 146 104l-7 10L45 50z" fill="#7d5a34" /><path d="M10 34 42 4l36 40-32 30z" fill="#4b5956" /><path d="M10 34 42 4l8 9-32 30z" fill="#8c9995" />
        </svg>
        <canvas ref={sparks} className="pointer-events-none absolute inset-0 h-full w-full" />
      </div>
      <div ref={bar} className="forge-bar relative mt-4 rounded-[4px]" aria-hidden="true"><span ref={mark} className="forge-mark absolute -inset-y-1.5 left-0 block rounded-sm" /></div>
      <div className="mt-5 flex min-h-[48px] items-center justify-between gap-4">
        <button className="btn stone btn-molten" onClick={strike}><Hammer size={16} aria-hidden="true" /> {done ? "Forge another" : "Strike"}</button>
        <div className="text-right" role="status">
          {done ? <><p className="clock-num text-2xl"><span className="heated">{total}%</span></p><p className="text-[0.9375rem] font-semibold">{grade}</p></> : <p className="font-semibold">{word || `${BLOWS} blows`}{word && <span className="block text-sm font-normal text-white/80">{BLOWS - hits.length} to go</span>}</p>}
        </div>
      </div>
    </div>
  );
};

export default Forge;

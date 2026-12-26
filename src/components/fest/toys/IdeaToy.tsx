import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { useReducedMotion } from "framer-motion";
import { Play, RotateCcw } from "lucide-react";
import { GROUND, orders, scrap, TALL, trial, WIDE, type Order } from "./orders";

const art: Record<string, ReactNode> = {
  Plank: <><rect width="112" height="13" rx="2" fill="#a9794a" /><path d="M6 4.5h58M40 9h66" stroke="#7f5630" strokeWidth="1.4" /></>,
  Cardboard: <><rect width="76" height="9" rx="1.5" fill="#cda066" /><path d="M2 4.5h72" stroke="#a27540" strokeWidth="2.4" strokeDasharray="3 2.6" /></>,
  Stick: <><rect width="62" height="8" rx="4" fill="#d9c08c" /><path d="M6 5.2h40" stroke="#b79a62" strokeWidth="1.2" /></>,
  "Tin can": <><rect width="32" height="44" rx="4" fill="#9aa5a1" /><rect y="11" width="32" height="21" fill="#e5672a" /><path d="M5 0v44" stroke="#c5cfcc" strokeWidth="3" opacity=".6" /></>,
  "Paper roof": <><path d="M46 0 92 36H0Z" fill="#ff7a2f" /><path d="M46 0 62 36H30Z" fill="#df5c1c" /></>,
};
/** The pieces wait on a shelf under the ground, drawn smaller. */
const SMALL = 0.56, SHELF = 276;
const slots = (() => {
  const gap = (WIDE - 20 - scrap.reduce((s, p) => s + p.w * SMALL, 0)) / (scrap.length - 1);
  let x = 10;
  return scrap.map((p) => { const at = x + (p.w * SMALL) / 2; x += p.w * SMALL + gap; return at; });
})();

interface Spot { x: number; y: number; turn: number; out: boolean }
const shelved = () => scrap.map((_, i): Spot => ({ x: slots[i], y: SHELF, turn: 0, out: false }));

const Sprout = ({ x, y, k = 1 }: { x: number; y: number; k?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}><path d="M0 0V-17" stroke="#7a5a2e" strokeWidth="3" /><path d="M0-10C-15-10-16-22-15-27-4-27 1-19 0-10ZM0-15C0-28 8-33 16-32 17-21 10-14 0-15Z" fill="#5baf7a" /></g>
);

/** What stands on the board before anything is built. */
const Scene = ({ order }: { order: Order }) => (
  <svg viewBox={`0 0 ${WIDE} ${TALL}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
    <path d={Array.from({ length: 11 }, (_, i) => `M${30 * (i + 1)} 0V${GROUND}`).join("") + Array.from({ length: 7 }, (_, i) => `M0 ${GROUND - 30 * (i + 1)}H${WIDE}`).join("")} stroke="#fff" strokeOpacity="0.05" /><rect y={GROUND} width={WIDE} height="9" fill="#4a3526" /><rect y={GROUND + 9} width={WIDE} height={TALL} fill="#10181a" />
    {order.scene === "rain" && <>{[152, 178, 204].map((x, i) => <Sprout key={x} x={x} y={GROUND} k={i === 1 ? 0.95 : 0.8} />)}</>}
    {order.scene === "pipe" && <>
      <path d="M0 14h62q22 0 22 20h-17q0-5-7-5H0z" fill="#75827e" /><path d="M0 17h62q17 0 19 12" stroke="#aab5b1" strokeWidth="2.5" fill="none" /><rect x="62" y="30" width="27" height="7" rx="2" fill="#55615e" />
      <path d={`M${order.fixed[0].map((p) => p.join(" ")).join("L")}Z`} fill="#26302f" /><path d="M190 162 176 236h28z" fill="#36423f" />
      {[262, 283, 304].map((x) => <Sprout key={x} x={x} y={GROUND} k={0.8} />)}
    </>}
    {order.scene === "ball" && <>
      <path d="M0 8h54M46 8v5" stroke="#75827e" strokeWidth="6" strokeLinecap="round" />
      <path d="M270 202h72v34h-72z" fill="#1b1410" /><path d="M335 184h7v52h-72v-34h7v27h58z" fill="#a9794a" /><path d="M277 212h58M277 222h58" stroke="#7f5630" strokeWidth="5" />
    </>}
  </svg>
);

/** Build to order. Everything costs coins, and whatever is left of the customer's budget is yours. */
const IdeaToy = () => {
  const board = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), calm = useReducedMotion();
  const [k, setK] = useState(1), [at, setAt] = useState(0), [spots, setSpots] = useState(shelved), [held, setHeld] = useState(-1);
  const [state, setState] = useState<"build" | "test" | "won" | "lost" | "paid">("build"), [earned, setEarned] = useState<number[]>([]), [best, setBest] = useState(0);
  const order = orders[at], spent = spots.reduce((s, p, i) => s + (p.out ? scrap[i].cost : 0), 0), left = order.budget - spent, busy = state === "test" || state === "won" || state === "paid";
  const total = earned.reduce((a, b) => a + b, 0);

  useLayoutEffect(() => {
    const el = board.current!, ro = new ResizeObserver(() => setK(el.clientWidth / WIDE));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const wipe = useCallback(() => { const c = canvas.current; c?.getContext("2d")?.clearRect(0, 0, c.width, c.height); }, []);
  const change = (i: number, next: Partial<Spot>) => {
    setSpots((all) => all.map((s, n) => (n === i ? { ...s, ...next } : s)));
    if (state === "lost") { setState("build"); wipe(); }
  };
  const back = (i: number) => change(i, { x: slots[i], y: SHELF, turn: 0, out: false });
  const tilt = (i: number) => change(i, { turn: spots[i].turn + 22.5 });

  const grab = (e: PointerEvent, i: number) => {
    if (busy || e.button !== 0) return;
    const el = e.currentTarget as HTMLElement, start = spots[i], from = { x: e.clientX, y: e.clientY }, lift = e.pointerType === "touch" ? 30 : 0;
    // From the shelf it jumps under the finger. On the board it keeps its place in the hand.
    const box = board.current!.getBoundingClientRect(), off = start.out ? { x: start.x - (from.x - box.left) / k, y: start.y - (from.y - box.top) / k } : { x: 0, y: -lift };
    let moved = false, now = start;
    el.setPointerCapture(e.pointerId);
    const move = (ev: globalThis.PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - from.x, ev.clientY - from.y) < 6) return;
      moved = true;
      setHeld(i);
      const r = board.current!.getBoundingClientRect(), x = (ev.clientX - r.left) / k + off.x, y = (ev.clientY - r.top) / k + off.y;
      now = { ...start, x: Math.max(6, Math.min(WIDE - 6, x)), y: Math.max(10, Math.min(TALL - 20, y)), out: y < GROUND + 6 };
      change(i, now);
    };
    const up = (ev: globalThis.PointerEvent) => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      setHeld(-1);
      if (moved) { if (!now.out) back(i); } else if (ev.type === "pointerup") { if (start.out) tilt(i); else change(i, { x: WIDE / 2, y: 90, out: true }); }
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  };
  const keys = (e: KeyboardEvent, i: number) => {
    if (busy) return;
    const s = spots[i], go = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key];
    if (go && s.out) change(i, { x: Math.max(6, Math.min(WIDE - 6, s.x + go[0])), y: Math.max(10, Math.min(GROUND, s.y + go[1])) });
    else if (e.key === "Enter" || e.key === " ") { if (s.out) tilt(i); else change(i, { x: WIDE / 2, y: 90, out: true }); }
    else if ((e.key === "Delete" || e.key === "Backspace") && s.out) back(i);
    else return;
    e.preventDefault();
  };

  // Let it come down on what was built.
  useEffect(() => {
    if (state !== "test") return;
    const el = canvas.current!, ctx = el.getContext("2d")!, dpr = Math.min(devicePixelRatio, 2), w = el.clientWidth, s = (w / WIDE) * dpr;
    el.width = w * dpr; el.height = el.clientHeight * dpr;
    const run = trial(order, spots.flatMap((p, i) => (p.out ? [{ shape: scrap[i].shape, x: p.x, y: p.y, turn: p.turn }] : []))), way: [number, number][] = [];
    const paint = () => {
      ctx.setTransform(s, 0, 0, s, 0, 0);
      ctx.clearRect(0, 0, WIDE, TALL);
      if (order.scene === "ball") {
        const b = run.drops[0];
        if (!b) return;
        // The way it took, to learn from.
        ctx.fillStyle = "rgba(255,179,71,0.5)";
        for (let i = 0; i < way.length; i += 3) { ctx.beginPath(); ctx.arc(way[i][0], way[i][1], 1.6, 0, 6.3); ctx.fill(); }
        const g = ctx.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, 9);
        g.addColorStop(0, "#ffe2a8"); g.addColorStop(0.5, "#ff8a2c"); g.addColorStop(1, "#b43c0c");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, 9, 0, 6.3); ctx.fill();
        return;
      }
      ctx.strokeStyle = "#a9cfd6"; ctx.lineCap = "round"; ctx.lineWidth = 2;
      ctx.beginPath();
      for (const d of run.drops) if (!d.gone) { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.vx * 0.018, d.y - Math.max(d.vy, 60) * 0.018); }
      ctx.stroke();
    };
    let raf = 0, last = performance.now();
    const end = () => { paint(); setState(run.won ? "won" : "lost"); };
    if (calm) { while (!run.done) run.run(1 / 30); end(); return; }
    const frame = (now: number) => {
      run.run(Math.min((now - last) / 1000, 0.05));
      last = now;
      if (run.drops[0]) way.push([run.drops[0].x, run.drops[0].y]);
      paint();
      if (run.done) end(); else raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // The build cannot change while it is being tested.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const open = (n: number) => { wipe(); setSpots(shelved()); setAt(n); setState("build"); };
  const deliver = () => {
    const all = [...earned, left];
    setEarned(all);
    if (at + 1 < orders.length) open(at + 1);
    else { setBest((b) => Math.max(b, all.reduce((a, b) => a + b, 0))); setState("paid"); }
  };
  const news = state === "won" ? `${order.good} ${left} ${left === 1 ? "coin is" : "coins are"} yours.`
    : state === "lost" ? order.bad
    : state === "paid" ? `Three orders, ${total} coins of profit.${total < best ? ` Your best is ${best}.` : " Can you build cheaper?"}`
    : left < 0 ? "That costs more than they pay."
    : spent ? "Tap a piece to tilt it." : "Drag scrap onto the board. What you don't spend is your profit.";

  return (
    <>
      <div className="flex items-end justify-between gap-4">
        <div><p className="text-sm text-white/75">Order {at + 1} of {orders.length}</p><p className="display text-lg leading-tight">{order.ask}</p></div>
        <p className="shrink-0 text-right text-sm text-white/75">They pay {order.budget}<span className={`block text-base font-semibold tabular-nums ${left < 0 ? "text-[#ff9b7a]" : "text-gold"}`}>{left < 0 ? `${-left} over` : `${left} for you`}</span></p>
      </div>
      <div ref={board} className="relative mt-3.5 overflow-hidden rounded-[10px] bg-black/40" style={{ aspectRatio: `${WIDE} / ${TALL}` }}>
        <Scene order={order} />
        {scrap.map((p, i) => {
          const s = spots[i], size = s.out || held === i ? 1 : SMALL;
          return (
            <div
              key={i} role="button" tabIndex={0} aria-disabled={busy}
              aria-label={`${p.name}, ${p.cost} coins. ${s.out ? "Arrow keys move it, Enter tilts it, Delete puts it back." : "Enter puts it on the board."}`}
              onPointerDown={(e) => grab(e, i)} onKeyDown={(e) => keys(e, i)}
              className={`absolute left-0 top-0 grid touch-none select-none place-items-center rounded ${busy ? "" : "cursor-grab active:cursor-grabbing"}`}
              // A thin plank is hard to hit with a finger, so the area round it counts too.
              style={{ width: Math.max(p.w * size * k, 34), height: Math.max(p.h * size * k, 38), transform: `translate(${s.x * k}px, ${s.y * k}px) translate(-50%, -50%) rotate(${s.turn}deg)`, zIndex: held === i ? 3 : s.out ? 2 : 1, transition: held === i ? undefined : "transform .22s var(--ease)" }}
            >
              <svg viewBox={`0 0 ${p.w} ${p.h}`} style={{ width: p.w * size * k, height: p.h * size * k }} className="pointer-events-none block overflow-visible drop-shadow-[0_3px_3px_rgb(0_0_0/0.45)]" aria-hidden="true">{art[p.name]}</svg>
            </div>
          );
        })}
        {scrap.map((p, i) => <span key={i} className={`pointer-events-none absolute -translate-x-1/2 text-xs font-semibold tabular-nums transition-opacity ${spots[i].out ? "opacity-30" : "text-gold"}`} style={{ left: slots[i] * k, bottom: 7 }} aria-hidden="true">{p.cost}</span>)}
        <canvas ref={canvas} className="!pointer-events-none absolute inset-0 z-[4] h-full w-full" aria-hidden="true" />
      </div>
      <div className="mt-4 flex min-h-[48px] items-center justify-between gap-4">
        <p role="status" className="text-[0.9375rem] leading-snug text-white/85">{news}</p>
        <div className="flex shrink-0 items-center gap-2.5">
          {spent > 0 && !busy && <button onClick={() => open(at)} aria-label="Clear the board" title="Clear the board" className="grid h-11 w-11 place-items-center rounded-full bg-white/10 transition-colors hover:bg-flame hover:text-ink"><RotateCcw size={17} /></button>}
          {state === "won" ? <button onClick={deliver} className="btn stone btn-molten">{at + 1 < orders.length ? "Next order" : "Get paid"}</button>
            : state === "paid" ? <button onClick={() => { setEarned([]); open(0); }} className="btn stone btn-molten"><RotateCcw size={16} aria-hidden="true" /> Again</button>
            : <button onClick={() => { wipe(); setState("test"); }} disabled={left < 0 || state === "test"} className="btn stone btn-molten disabled:opacity-50"><Play size={15} fill="currentColor" aria-hidden="true" /> Test</button>}
        </div>
      </div>
    </>
  );
};

export default IdeaToy;

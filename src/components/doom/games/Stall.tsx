import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useReducedMotion } from "framer-motion";
import { RotateCcw, Store } from "lucide-react";
import standing from "@/assets/doom/igno-stand.webp";
import { useOnScreen } from "@/lib/useOnScreen";
import { ceiling, COST, DEAREST, MOST, PURSE, sell, week } from "./market";

type Sale = ReturnType<typeof sell>;
/** Seconds between two customers, and how long each of them takes. */
const GAP = 0.34, VISIT = 2.1;
const COATS = ["#5d6c69", "#7a5a48", "#4d6470", "#83776a", "#5a5266"], SKIN = ["#c98d62", "#a86f48", "#d9a77c", "#8a5637"];

/** Five days of selling cold drinks on the edge of a volcano. How many to make, and what to ask for them? */
const Stall = () => {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const on = useOnScreen(box, "80px"), calm = useReducedMotion();
  const [days, setDays] = useState(week), [day, setDay] = useState(0), [purse, setPurse] = useState(PURSE);
  const [made, setMade] = useState(8), [price, setPrice] = useState(25);
  const [phase, setPhase] = useState<"plan" | "open" | "closed" | "over">("plan"), [sale, setSale] = useState<Sale>();
  const most = Math.min(MOST, Math.floor(purse / COST)), making = Math.min(made, most), best = useMemo(() => ceiling(days), [days]);
  const now = useRef({ making, price, day }), igno = useRef<HTMLImageElement>();
  now.current = { making, price, day };

  useEffect(() => {
    const el = canvas.current, ctx = el?.getContext("2d");
    if (!el || !ctx || !on) return;
    const dpr = Math.min(devicePixelRatio, 2);
    let raf = 0, w = 0, h = 0;
    const begin = performance.now(), length = sale ? sale.each.length * GAP + VISIT : 0;
    const size = () => { w = el.clientWidth; h = el.clientHeight; el.width = w * dpr; el.height = h * dpr; };

    const person = (i: number, x: number, y: number, step: number, face: number, cup: boolean) => {
      const tall = 30 + ((i * 7) % 5) * 1.6, bob = Math.abs(Math.sin(step * 9)) * 1.6, coat = COATS[i % COATS.length];
      ctx.save();
      ctx.translate(x, y - bob);
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.beginPath(); ctx.ellipse(0, bob + 1, 10, 2.6, 0, 0, 6.3); ctx.fill();
      ctx.scale(face, 1);
      ctx.strokeStyle = "#1a2324"; ctx.lineWidth = 4.4; ctx.lineCap = "round";
      const leg = Math.sin(step * 9) * 4.5;
      ctx.beginPath(); ctx.moveTo(-2.5, -11); ctx.lineTo(-2.5 + leg, 0); ctx.moveTo(2.5, -11); ctx.lineTo(2.5 - leg, 0); ctx.stroke();
      ctx.fillStyle = coat;
      ctx.beginPath(); ctx.roundRect(-8, -tall, 16, tall - 8, [8, 8, 4, 4]); ctx.fill();
      // Lit from behind by the lava.
      ctx.fillStyle = "rgba(255,138,44,0.4)";
      ctx.beginPath(); ctx.roundRect(-8, -tall, 3, tall - 8, [8, 0, 0, 4]); ctx.fill();
      ctx.fillStyle = SKIN[i % SKIN.length];
      ctx.beginPath(); ctx.arc(1, -tall - 4.5, 6.6, 0, 6.3); ctx.fill();
      ctx.fillStyle = "#191314";
      ctx.beginPath(); ctx.arc(0.2, -tall - 6.4, 6.6, Math.PI * 0.95, Math.PI * 1.98); ctx.fill();
      if (cup) { ctx.fillStyle = "#cfe9ea"; ctx.fillRect(9, -tall + 9, 6, 8); ctx.fillStyle = "#ff7a2f"; ctx.fillRect(9, -tall + 12, 6, 3); }
      ctx.restore();
    };
    const says = (text: string, x: number, y: number, a: number) => {
      ctx.globalAlpha = a;
      ctx.font = "700 12px Figtree, sans-serif";
      ctx.textAlign = "center";
      const tw = ctx.measureText(text).width + 14;
      ctx.fillStyle = "#f7f9f8"; ctx.beginPath(); ctx.roundRect(x - tw / 2, y - 20, tw, 20, 7); ctx.moveTo(x - 4, y - 1); ctx.lineTo(x, y + 5); ctx.lineTo(x + 4, y - 1); ctx.fill();
      ctx.fillStyle = "#141c1d"; ctx.fillText(text, x, y - 5.5);
      ctx.globalAlpha = 1;
    };

    const paint = (t: number) => {
      const { making, price } = now.current, floor = h - 20, shop = 14, wide = 112, door = shop + wide + 20;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const sky = ctx.createLinearGradient(0, 0, 0, floor);
      sky.addColorStop(0, "#130d0c"); sky.addColorStop(0.62, "#4a1a0c"); sky.addColorStop(1, "#b8450f");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
      // The volcano, with its glow.
      const vx = w * 0.72, glow = ctx.createRadialGradient(vx, h * 0.3, 0, vx, h * 0.3, h * 0.6);
      glow.addColorStop(0, "rgba(255,150,60,0.75)"); glow.addColorStop(1, "rgba(255,90,20,0)");
      ctx.fillStyle = glow; ctx.fillRect(0, 0, w, floor);
      ctx.fillStyle = "#1c1210";
      ctx.beginPath(); ctx.moveTo(vx - 150, floor); ctx.lineTo(vx - 62, h * 0.52); ctx.lineTo(vx - 22, h * 0.3); ctx.lineTo(vx + 20, h * 0.31); ctx.lineTo(vx + 58, h * 0.55); ctx.lineTo(vx + 150, floor); ctx.fill();
      ctx.strokeStyle = "#ff8a2c"; ctx.lineWidth = 3; ctx.lineJoin = "round";
      ctx.beginPath(); ctx.moveTo(vx - 18, h * 0.31); ctx.lineTo(vx - 6, h * 0.42); ctx.lineTo(vx - 14, h * 0.54); ctx.lineTo(vx + 4, h * 0.68); ctx.stroke();
      ctx.fillStyle = "#2a1a13"; ctx.fillRect(0, floor - 1, w, h);
      ctx.fillStyle = "#5a2f18"; ctx.fillRect(0, floor - 1, w, 2);

      // The stall: Igno behind his counter, under the awning.
      ctx.fillStyle = "#0c1112"; ctx.fillRect(shop + 5, 40, wide - 10, floor - 40);
      const pic = igno.current;
      if (pic?.naturalWidth) { const ih = floor - 56, iw = (ih * pic.naturalWidth) / pic.naturalHeight; ctx.drawImage(pic, shop + wide / 2 - iw / 2, 46, iw, ih); }
      ctx.fillStyle = "#3a4644"; ctx.fillRect(shop + 2, 30, 5, floor - 30); ctx.fillRect(shop + wide - 7, 30, 5, floor - 30);
      const counter = floor - 40;
      ctx.fillStyle = "#6b4a2c"; ctx.fillRect(shop, counter, wide, 40);
      ctx.fillStyle = "#8d6640"; ctx.fillRect(shop - 4, counter - 5, wide + 8, 7);
      ctx.strokeStyle = "#533820"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(shop, counter + 15); ctx.lineTo(shop + wide, counter + 15); ctx.moveTo(shop, counter + 28); ctx.lineTo(shop + wide, counter + 28); ctx.stroke();
      const n = 7, s = (wide + 16) / n;
      for (let i = 0; i < n; i++) { ctx.fillStyle = i % 2 ? "#1b2425" : "#ff7a2f"; ctx.beginPath(); ctx.roundRect(shop - 8 + i * s, 20, s + 0.4, 25, [0, 0, s / 2, s / 2]); ctx.fill(); }
      ctx.fillStyle = "#0a1011"; ctx.fillRect(shop - 8, 17, wide + 16, 5);
      // What is left on the counter, and the price below it.
      const taken = sale ? sale.each.filter((e, i) => e === "buys" && t > i * GAP + 0.85).length : 0;
      for (let i = 0; i < Math.min(12, making - taken); i++) { const cx = shop + 8 + i * 8.6; ctx.fillStyle = "#cfe9ea"; ctx.fillRect(cx, counter - 14, 6, 9); ctx.fillStyle = "#ff7a2f"; ctx.fillRect(cx, counter - 11, 6, 3); }
      ctx.fillStyle = "#10181a"; ctx.beginPath(); ctx.roundRect(shop + wide / 2 - 23, counter + 7, 46, 25, 4); ctx.fill();
      ctx.fillStyle = "#ffb347"; ctx.font = "800 17px Tektur, Figtree, sans-serif"; ctx.textAlign = "center"; ctx.fillText(String(price), shop + wide / 2, counter + 26);

      sale?.each.forEach((what, i) => {
        const a = (t - i * GAP) / VISIT;
        if (a < 0 || a > 1) return;
        const start = w + 16, come = Math.min(1, a / 0.4), go = Math.max(0, (a - 0.62) / 0.38);
        const x = go ? door + (start - door) * go : start + (door - start) * come, lane = floor + 2 + (i % 3) * 6 + (go ? 1 : 0), walking = come < 1 || go > 0;
        person(i, x, lane, walking ? t + i : 0, go ? 1 : -1, what === "buys" && a > 0.42);
        if (a > 0.4 && a < 0.86) {
          const fade = Math.min(1, (a - 0.4) * 14, (0.86 - a) * 9);
          if (what === "buys") { ctx.globalAlpha = fade; ctx.fillStyle = "#ffd98a"; ctx.font = "800 15px Tektur, Figtree, sans-serif"; ctx.textAlign = "center"; ctx.fillText(`+${price}`, x, lane - 48 - (a - 0.4) * 38); ctx.globalAlpha = 1; }
          else says(what === "dear" ? "Too much" : "None left?", x, lane - 46, fade);
        }
      });
    };
    size();
    if (!igno.current) { igno.current = new Image(); igno.current.src = standing; }
    const still = () => paint(sale ? 1e3 : 0);
    igno.current.addEventListener("load", still);
    void document.fonts?.ready.then(still);
    const ro = new ResizeObserver(() => { size(); if (phase !== "open") still(); });
    ro.observe(el);
    if (phase === "open") {
      const frame = (at: number) => { const t = (at - begin) / 1000; paint(t); if (t > length) setPhase("closed"); else raf = requestAnimationFrame(frame); };
      raf = requestAnimationFrame(frame);
    } else still();
    const pic = igno.current;
    return () => { cancelAnimationFrame(raf); ro.disconnect(); pic.removeEventListener("load", still); };
  }, [on, phase, sale, making, price]);

  const open = () => { setSale(sell(days[day].crowd, making, price)); setPhase(calm ? "closed" : "open"); };
  const after = sale ? purse - making * COST + sale.sold * price : purse;
  const tomorrow = () => {
    setPurse(after);
    setSale(undefined);
    if (day === days.length - 1 || after < COST) setPhase("over");
    else { setDay(day + 1); setPhase("plan"); }
  };
  const again = () => { setDays(week()); setDay(0); setPurse(PURSE); setMade(8); setPrice(25); setSale(undefined); setPhase("plan"); };

  const share = (purse - PURSE) / (best - PURSE);
  const grade = purse < COST ? "Out of coins. Closed for good." : share > 0.8 ? "You were born for this." : share > 0.6 ? "A good head for business." : share > 0.35 ? "Still standing." : "The volcano did better.";
  const report = sale && [
    `Sold ${sale.sold} of ${making}.`,
    sale.dear > 0 && `${sale.dear} ${sale.dear === 1 ? "person" : "people"} found it too expensive.`,
    sale.late > 0 && `${sale.late} came too late.`,
    sale.left > 0 && `${sale.left} melted.`,
  ].filter(Boolean).join(" ");
  const fill = (v: number, a: number, b: number) => ({ "--fill": `${b > a ? ((v - a) / (b - a)) * 100 : 100}%` }) as CSSProperties;

  return (
    <div ref={box} className="plate p-6 sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <h3 className="text-xl">Last shop standing</h3>
        <p className="shrink-0 text-right text-sm leading-tight text-white/75"><span className="clock-num text-[1.35rem]"><span className="heated">{phase === "closed" ? after : purse}</span></span><span className="block">coins</span></p>
      </div>
      <p className="mt-1 text-[0.9375rem] leading-snug text-white/85">Five days to sell cold drinks on the edge of a volcano. Each one costs {COST} to make, and by night they melt.</p>
      <canvas ref={canvas} className="mt-4 block h-[190px] w-full rounded-[10px]" aria-hidden="true" />
      {phase === "over" ? (
        <div className="mt-4 min-h-[150px]" role="status">
          <p className="display text-lg">{grade}</p>
          <p className="mt-1.5 text-[0.9375rem] leading-snug text-white/85">You started with {PURSE} coins and ended with {purse}. The most anyone could have made this week was {best}.</p>
        </div>
      ) : (
        <div className="mt-4 min-h-[150px]">
          <p className="min-h-[2.75em] text-[0.9375rem] leading-snug" role="status"><span className="font-semibold text-gold">Day {day + 1}. </span>{phase === "closed" ? report : days[day].news}</p>
          <div className={`mt-2.5 grid grid-cols-2 gap-5 transition-opacity ${phase === "plan" ? "" : "opacity-50"}`}>
            <label className="block"><span className="flex justify-between text-sm"><span>Make</span><b className="tabular-nums">{making}</b></span>
              <input type="range" className="slider mt-1.5" min={1} max={most} value={making} disabled={phase !== "plan"} aria-valuetext={`${making} drinks, ${making * COST} coins`} onChange={(e) => setMade(Number(e.target.value))} style={fill(making, 1, most)} /></label>
            <label className="block"><span className="flex justify-between text-sm"><span>Price</span><b className="tabular-nums">{price}</b></span>
              <input type="range" className="slider mt-1.5" min={5} max={DEAREST} step={5} value={price} disabled={phase !== "plan"} aria-valuetext={`${price} coins each`} onChange={(e) => setPrice(Number(e.target.value))} style={fill(price, 5, DEAREST)} /></label>
          </div>
        </div>
      )}
      <div className="mt-3 flex min-h-[48px] items-center justify-between gap-4">
        {phase === "plan" ? <button className="btn stone btn-molten" onClick={open}><Store size={16} aria-hidden="true" /> Open the stall</button>
          : phase === "open" ? <button className="btn btn-iron" onClick={() => setPhase("closed")}>Skip to closing</button>
          : phase === "closed" ? <button className="btn stone btn-molten" onClick={tomorrow}>{day === days.length - 1 || after < COST ? "See how you did" : "Next day"}</button>
          : <button className="btn stone btn-molten" onClick={again}><RotateCcw size={16} aria-hidden="true" /> New week</button>}
        {phase === "plan" && <p className="text-right text-sm text-white/75">Making them<b className="block text-base tabular-nums text-white">{making * COST} coins</b></p>}
        {phase === "closed" && <p className="text-right text-sm text-white/75">Today<b className={`block text-base tabular-nums ${after >= purse ? "text-gold" : "text-[#ff9b7a]"}`}>{after >= purse ? "+" : "−"}{Math.abs(after - purse)}</b></p>}
      </div>
    </div>
  );
};

export default Stall;

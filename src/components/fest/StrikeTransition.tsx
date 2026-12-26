import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { gate } from "@/components/doom/gate";
import { hold } from "@/lib/hold";
import ironUrl from "@/assets/doom/iron.webp";
import maskUrl from "@/assets/doom/mask.webp";
import holesUrl from "@/assets/doom/mask-holes.webp";

type Point = { x: number; y: number };
const StrikeContext = createContext<(from: Point) => void>(() => {});
export const useStrike = () => useContext(StrikeContext);

const picture = (src: string) => { const i = new Image(); i.src = src; return i; };
let art: { iron: HTMLImageElement; mask: HTMLImageElement; holes: HTMLImageElement } | undefined;
const loadArt = () => (art ??= { iron: picture(ironUrl), mask: picture(maskUrl), holes: picture(holesUrl) });

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/* When things happen, in seconds. */
const CLOSE = 0.42, SHUT = 0.76, LONGEST = 9, SHOW = 0.3, THROUGH = 0.95;

interface Branch { pts: Point[]; from: number; to: number; w: number }
/** Fissures running out from where the match was struck. */
const fissures = (at: Point, reach: number) => {
  const all: Branch[] = [];
  const grow = (p: Point, angle: number, left: number, w: number, from: number) => {
    const pts = [p];
    let a = angle, { x, y } = p, gone = 0;
    while (gone < left) {
      const step = 16 + Math.random() * 34;
      a += (angle - a) * 0.35 + (Math.random() - 0.5) * 1.15;
      x += Math.cos(a) * step; y += Math.sin(a) * step; gone += step;
      pts.push({ x, y });
      if (w > 2 && Math.random() < 0.13) grow({ x, y }, a + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.5), (left - gone) * 0.45, w * 0.55, from + gone / reach);
    }
    all.push({ pts, from, to: from + gone / reach, w });
  };
  const N = 7, turn = Math.random() * 6.28;
  for (let i = 0; i < N; i++) grow(at, turn + (i / N) * 6.283 + (Math.random() - 0.5) * 0.4, reach * (0.75 + Math.random() * 0.3), 4.4 + Math.random() * 2.6, 0);
  return all;
};

/** The whole gate as one picture: riveted iron with his mask forged into it, and holes where the eyes are. */
const buildGate = (w: number, h: number, dpr: number) => {
  const { iron, mask, holes } = loadArt(), el = document.createElement("canvas"), g = el.getContext("2d")!;
  el.width = w * dpr; el.height = h * dpr;
  g.scale(dpr, dpr);
  g.fillStyle = "#1a2324";
  g.fillRect(0, 0, w, h);
  if (iron.naturalWidth) { g.fillStyle = g.createPattern(iron, "repeat")!; g.fillRect(0, 0, w, h); }
  const light = g.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, Math.hypot(w, h) * 0.55);
  light.addColorStop(0, "rgba(130,145,140,0.16)");
  light.addColorStop(1, "rgba(2,5,6,0.78)");
  g.fillStyle = light;
  g.fillRect(0, 0, w, h);
  // Bands of thicker iron with rivets along them.
  const band = Math.max(46, Math.min(w, h) * 0.09);
  for (const y of [h * 0.1, h * 0.5, h * 0.9]) {
    const face = g.createLinearGradient(0, y - band / 2, 0, y + band / 2);
    face.addColorStop(0, "#56625f"); face.addColorStop(0.07, "#2b3636"); face.addColorStop(0.9, "#182021"); face.addColorStop(1, "#070b0c");
    g.shadowColor = "rgba(0,0,0,0.8)"; g.shadowBlur = 22; g.shadowOffsetY = 9 * dpr;
    g.fillStyle = face;
    g.fillRect(-20, y - band / 2, w + 40, band);
    g.shadowColor = "transparent";
    for (let x = (w / 2) % (band * 1.35); x < w; x += band * 1.35) {
      const r = band * 0.13, bolt = g.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r);
      bolt.addColorStop(0, "#aab5b1"); bolt.addColorStop(0.5, "#56625f"); bolt.addColorStop(1, "#1b2424");
      g.fillStyle = "rgba(0,0,0,0.5)"; g.beginPath(); g.arc(x + 1, y + 3, r * 1.15, 0, 6.29); g.fill();
      g.fillStyle = bolt; g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill();
    }
  }
  const mw = Math.min(w * 0.94, h * 0.92), mh = (mw * 1173) / 1265, mx = (w - mw) / 2, my = (h - mh) / 2;
  if (mask.naturalWidth) {
    g.save();
    g.shadowColor = "rgba(0,0,0,0.9)"; g.shadowBlur = 60; g.shadowOffsetY = 20 * dpr;
    g.drawImage(mask, mx, my, mw, mh);
    g.restore();
    g.globalCompositeOperation = "destination-out";
    g.drawImage(holes, mx, my, mw, mh);
    g.globalCompositeOperation = "source-over";
    // Drawn again without a shadow, for a clean edge round the eyes.
    g.drawImage(mask, mx, my, mw, mh);
  }
  return { el, mx, my, mw, mh, eyes: [0.249, 0.7494].map((x) => ({ x: mx + mw * x, y: my + mh * 0.416 })) };
};

/**
 * The way into the fest. The page cracks open where it was struck, an iron gate with Igno's mask
 * on it slams shut, its eyes light up while the fest is built behind it, and then we fall through one of them.
 */
const Gate = ({ from, enter, done }: { from: Point; enter: () => void; done: () => void }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current!, ctx = el.getContext("2d")!;
    const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio, w < 768 ? 1.5 : 1.25);
    el.width = w * dpr; el.height = h * dpr;
    const reach = Math.hypot(Math.max(from.x, w - from.x), Math.max(from.y, h - from.y)), cracks = fissures(from, reach);
    let door: ReturnType<typeof buildGate> | undefined;
    const sparks: { x: number; y: number; vx: number; vy: number; life: number; r: number }[] = [];
    let raf = 0, last = performance.now(), t = 0, wait = 0, leave = -1, shut = false, entered = false, opened = false, built = false, off = () => {};

    const eyes = (glow: number, look: number) => {
      const d = door!;
      ctx.save();
      ctx.beginPath();
      for (const e of d.eyes) ctx.rect(e.x - d.mw * 0.2, e.y - d.mh * 0.15, d.mw * 0.4, d.mh * 0.3);
      ctx.clip();
      ctx.globalAlpha = 1 - look;
      ctx.fillStyle = "#050303";
      ctx.fillRect(0, 0, w, h);
      for (const e of d.eyes) {
        const r = d.mw * 0.21, fire = ctx.createRadialGradient(e.x, e.y + r * 0.1, 0, e.x, e.y, r);
        fire.addColorStop(0, `rgba(255,214,130,${glow})`); fire.addColorStop(0.3, `rgba(255,128,36,${glow})`); fire.addColorStop(1, `rgba(120,20,4,${glow * 0.75})`);
        ctx.fillStyle = fire;
        ctx.fillRect(e.x - r, e.y - r, r * 2, r * 2);
      }
      ctx.restore();
    };
    const frame = (now: number) => {
      // A slow frame while the fest is being built must not make the picture jump.
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (!door && t > 0.12) door = buildGate(w, h, dpr);

      if (t < SHUT) {
        ctx.fillStyle = `rgba(6,9,10,${0.72 * smooth(0, SHUT, t)})`;
        ctx.fillRect(0, 0, w, h);
        const run = smooth(0, 0.5, t) * 1.1;
        ctx.lineJoin = "bevel";
        ctx.lineCap = "round";
        ctx.globalCompositeOperation = "lighter";
        for (const [k, color] of [[4.2, "rgba(2,5,6,0.9)"], [5.5, "rgba(255,60,8,0.16)"], [2.4, "rgba(255,96,20,0.55)"], [0.9, "rgba(255,226,160,0.95)"]] as const) {
          ctx.globalCompositeOperation = k === 4.2 ? "source-over" : "lighter";
          ctx.strokeStyle = color;
          for (const b of cracks) {
            const shown = clamp((run - b.from) / Math.max(0.001, b.to - b.from)) * (b.pts.length - 1);
            if (shown <= 0) continue;
            ctx.lineWidth = b.w * k * (0.5 + 0.5 * smooth(0, 0.3, run - b.from));
            ctx.beginPath();
            ctx.moveTo(b.pts[0].x, b.pts[0].y);
            const n = Math.floor(shown);
            for (let i = 1; i <= n; i++) ctx.lineTo(b.pts[i].x, b.pts[i].y);
            if (n < b.pts.length - 1) { const a = b.pts[n], c = b.pts[n + 1], u = shown - n; ctx.lineTo(a.x + (c.x - a.x) * u, a.y + (c.y - a.y) * u); }
            ctx.stroke();
          }
        }
        const flash = 1 - smooth(0, 0.45, t), r = 60 + 340 * smooth(0, 0.4, t), pop = ctx.createRadialGradient(from.x, from.y, 0, from.x, from.y, r);
        pop.addColorStop(0, `rgba(255,220,150,${flash})`); pop.addColorStop(0.3, `rgba(255,120,30,${flash * 0.5})`); pop.addColorStop(1, "rgba(255,80,10,0)");
        ctx.fillStyle = pop;
        ctx.fillRect(from.x - r, from.y - r, r * 2, r * 2);
        ctx.globalCompositeOperation = "source-over";
      }

      if (door && t >= CLOSE) {
        hold.on = leave < 0;
        const k = clamp((t - CLOSE) / (SHUT - CLOSE)), closed = k * k * k, gap = (1 - closed) * (w / 2 + 40), after = Math.max(0, t - SHUT);
        if (k >= 1 && !shut) {
          shut = true;
          for (let i = 0; i < 110; i++) { const s = Math.random() < 0.5 ? -1 : 1; sparks.push({ x: w / 2, y: Math.random() * h, vx: s * (60 + Math.random() * 620), vy: -260 + Math.random() * 380, life: 0.5 + Math.random() * 0.8, r: 0.8 + Math.random() * 1.8 }); }
        }
        const knock = shut ? Math.exp(-after * 9) * 7 : 0;
        const glow = smooth(0.12, 0.5, after) * (0.84 + 0.16 * Math.sin(t * 5));

        if (leave < 0) {
          ctx.save();
          ctx.translate(Math.sin(t * 91) * knock, Math.cos(t * 77) * knock * 0.6);
          if (shut) eyes(glow, 0);
          for (const s of [-1, 1]) {
            ctx.save();
            ctx.translate(s * gap, 0);
            ctx.beginPath();
            if (s < 0) ctx.rect(-40, -40, w / 2 + 40.5, h + 80); else ctx.rect(w / 2 - 0.5, -40, w / 2 + 40, h + 80);
            ctx.clip();
            if (!shut) { ctx.fillStyle = "#050303"; ctx.fillRect(door.mx, door.my + door.mh * 0.25, door.mw, door.mh * 0.33); }
            ctx.drawImage(door.el, 0, 0, w, h);
            ctx.restore();
          }
          // The seam, white-hot for a moment.
          const hot = shut ? Math.exp(-after * 3.4) : 0;
          ctx.fillStyle = `rgba(0,0,0,${shut ? 0.75 : 0})`;
          ctx.fillRect(w / 2 - 1.5, 0, 3, h);
          if (hot > 0.02) {
            ctx.globalCompositeOperation = "lighter";
            const seam = ctx.createLinearGradient(w / 2 - 46, 0, w / 2 + 46, 0);
            seam.addColorStop(0, "rgba(255,80,10,0)"); seam.addColorStop(0.47, `rgba(255,120,30,${hot * 0.5})`); seam.addColorStop(0.5, `rgba(255,232,180,${hot})`); seam.addColorStop(0.53, `rgba(255,120,30,${hot * 0.5})`); seam.addColorStop(1, "rgba(255,80,10,0)");
            ctx.fillStyle = seam;
            ctx.fillRect(w / 2 - 46, 0, 92, h);
            ctx.globalCompositeOperation = "source-over";
          }
          ctx.restore();
        } else {
          // Through the eye nearest to where Igno will come down.
          const gone = t - leave, look = smooth(0, SHOW, gone), z = clamp((gone - SHOW * 0.45) / THROUGH), zoom = 1 + 15 * z ** 3, e = door.eyes[1];
          if (!opened && z > 0.42) { opened = true; gate.open(); }
          const mid = smooth(0, 0.75, z);
          ctx.globalAlpha = 1 - smooth(0.72, 1, z);
          ctx.translate(e.x + (w / 2 - e.x) * mid, e.y + (h / 2 - e.y) * mid);
          ctx.scale(zoom, zoom);
          ctx.translate(-e.x, -e.y);
          if (look < 1) eyes(glow, look);
          ctx.drawImage(door.el, 0, 0, w, h);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.globalAlpha = 1;
          if (z >= 1) { done(); return; }
        }
        for (const s of sparks) {
          s.life -= dt;
          if (s.life <= 0) continue;
          s.vy += 760 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
          ctx.strokeStyle = s.life > 0.55 ? "#ffe2a8" : "#ff7a2f";
          ctx.lineWidth = s.r * clamp(s.life * 2);
          ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 0.028, s.y - s.vy * 0.028); ctx.stroke();
        }
        // Two frames after it shuts, so the slam is on the screen before the heavy work starts.
        if (shut && !entered && after > 0.1) { entered = true; gate.shut(); off = gate.whenBuilt(() => { built = true; }); enter(); wait = now; }
        if (entered && leave < 0 && after > 0.62 && (built || (now - wait) / 1000 > LONGEST)) leave = t;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); off(); hold.on = false; if (!opened) gate.open(); };
    // It runs once, from start to end.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <canvas ref={ref} className="fixed inset-0 z-[9990] h-full w-full" aria-hidden="true" />;
};

/** Carries you into /fest. It lives above the router's pages, so that it survives the change of page. */
export const StrikeProvider = ({ children }: { children: ReactNode }) => {
  const [origin, setOrigin] = useState<Point | null>(null);
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  // The gate's pictures are fetched once the page has settled, so that it can shut without waiting for them.
  useEffect(() => {
    if (reduced) return;
    const t = window.setTimeout(loadArt, 4000);
    return () => window.clearTimeout(t);
  }, [reduced]);

  const strike = useCallback((from: Point) => {
    if (reduced) { navigate("/fest"); return; }
    loadArt();
    // On its way before the gate has even shut.
    void import("@/pages/FestPage").catch(() => undefined);
    void import("@/components/doom/world/DoomWorld").catch(() => undefined);
    setOrigin((now) => now ?? from);
  }, [navigate, reduced]);
  const enter = useCallback(() => navigate("/fest"), [navigate]);
  const done = useCallback(() => setOrigin(null), []);

  return (
    <StrikeContext.Provider value={strike}>
      {children}
      {origin && createPortal(<Gate from={origin} enter={enter} done={done} />, document.body)}
    </StrikeContext.Provider>
  );
};

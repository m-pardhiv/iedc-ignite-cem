import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Heart, Play, RotateCcw } from "lucide-react";
import a from "@/assets/rocks/a-hot.webp";
import b from "@/assets/rocks/b-hot.webp";
import c from "@/assets/rocks/c-hot.webp";
import caster from "@/assets/doom/igno-cast.webp";
import StoneText from "@/components/lava/StoneText";
import { useReducedMotion } from "framer-motion";
import { useOnScreen } from "@/lib/useOnScreen";

const picture = (src: string) => { const i = new Image(); i.src = src; return i; };
interface Rock { x: number; y: number; vx: number; vy: number; r: number; turn: number; spin: number; look: number }
interface Bit { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; hot: boolean }
interface Bolt { x: number; y: number; life: number }

/** Meteors come down on the college. Igno throws fire wherever you press. Three get through and it is over. */
const MeteorNight = () => {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const on = useOnScreen(box, "80px"), calm = useReducedMotion();
  const [round, setRound] = useState<"ready" | "playing" | "over">("ready");
  const [score, setScore] = useState(0), [lives, setLives] = useState(3), [best, setBest] = useState(0);
  const game = useRef({ playing: false, rocks: [] as Rock[], bits: [] as Bit[], bolts: [] as Bolt[], wait: 0.6, age: 0, score: 0, lives: 3, shake: 0, aim: { x: 0.6, y: 0.4, keys: false }, fire: (_x: number, _y: number) => {} });

  const start = () => {
    const g = game.current;
    Object.assign(g, { playing: true, rocks: [], bolts: [], wait: 0.5, age: 0, score: 0, lives: 3 });
    setScore(0);
    setLives(3);
    setRound("playing");
    canvas.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    const el = canvas.current, ctx = el?.getContext("2d");
    if (!el || !ctx || !on) return;
    const looks = [a, b, c].map(picture), igno = picture(caster), g = game.current;
    const dpr = Math.min(devicePixelRatio, innerWidth < 768 ? 1.5 : 1.75);
    let w = 0, h = 0, raf = 0, last = performance.now(), town: [x: number, w: number, h: number, lit: number[]][] = [];
    const size = () => {
      w = el.clientWidth; h = el.clientHeight;
      el.width = w * dpr; el.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // The college and its town, the same every time.
      let s = 77, x = -10;
      const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      town = [];
      while (x < w + 10) { const bw = 34 + r() * 58; town.push([x, bw, 26 + r() * h * 0.13, Array.from({ length: 40 }, () => r())]); x += bw + 2 + r() * 8; }
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);
    const ground = () => h - 74, hand = () => ({ x: Math.max(66, w * 0.5 - Math.min(600, w * 0.42)) + 38, y: ground() - Math.min(150, h * 0.34) });
    const burst = (x: number, y: number, n: number, force: number) => {
      for (let i = 0; i < n; i++) { const t = Math.random() * 6.28, v = force * (0.25 + Math.random()); g.bits.push({ x, y, vx: Math.cos(t) * v, vy: Math.sin(t) * v - force * 0.35, life: 0, max: 0.45 + Math.random() * 0.6, r: 1.5 + Math.random() * 4.5, hot: Math.random() < 0.66 }); }
    };
    g.fire = (x, y) => {
      g.bolts.push({ x, y, life: 0 });
      let best_ = -1, near = 1e9;
      g.rocks.forEach((k, i) => { const d = Math.hypot(k.x - x, k.y - y) - k.r; if (d < near) { near = d; best_ = i; } });
      if (near < 24) {
        const k = g.rocks.splice(best_, 1)[0];
        burst(k.x, k.y, 26, 210);
        if (g.playing) setScore(++g.score);
      } else burst(x, y, 5, 70);
    };
    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.04), t = now / 1000;
      last = now;
      if (g.playing) {
        g.age += dt;
        if ((g.wait -= dt) < 0) {
          g.wait = Math.max(0.36, 1.25 - g.age * 0.017) * (0.7 + Math.random() * 0.6);
          const fromX = w * (0.12 + Math.random() * 1.0), toX = w * (0.14 + Math.random() * 0.8), time = Math.max(1.5, 3.9 - g.age * 0.035) * (0.85 + Math.random() * 0.3);
          g.rocks.push({ x: fromX, y: -50, vx: (toX - fromX) / time, vy: (h + 20) / time, r: 17 + Math.random() * 13, turn: Math.random() * 6, spin: (Math.random() - 0.5) * 5, look: Math.floor(Math.random() * 3) });
        }
      }
      else if (!calm) {
        // Nobody is playing, so he keeps himself busy.
        if ((g.wait -= dt) < 0) {
          g.wait = 1.5 + Math.random() * 1.1;
          const x = w * (w < 768 ? 0.3 + Math.random() * 0.65 : 0.5 + Math.random() * 0.46);
          g.rocks.push({ x: x + w * 0.08, y: -50, vx: -w * 0.03, vy: h / 3.4, r: 15 + Math.random() * 13, turn: Math.random() * 6, spin: (Math.random() - 0.5) * 5, look: Math.floor(Math.random() * 3) });
        }
        const next = g.rocks.find((k) => k.y > h * (0.3 + (k.r % 1) * 0.28));
        if (next) g.fire(next.x, next.y);
      }
      ctx.save();
      ctx.clearRect(0, 0, w, h);
      g.shake *= Math.exp(-dt * 6);
      ctx.translate(Math.sin(t * 60) * g.shake * 9, Math.cos(t * 53) * g.shake * 9);

      // Glow on the horizon, then the town in front of it.
      const base = ground(), sky = ctx.createLinearGradient(0, base - h * 0.5, 0, base);
      sky.addColorStop(0, "rgba(255,90,20,0)");
      sky.addColorStop(1, `rgba(255,90,20,${0.2 + g.shake * 0.25})`);
      ctx.fillStyle = sky;
      ctx.fillRect(0, base - h * 0.5, w, h * 0.5);
      for (const [x, bw, bh, lit] of town) {
        ctx.fillStyle = "#0a1213";
        ctx.fillRect(x, base - bh, bw, bh);
        ctx.fillStyle = "#1b2627";
        ctx.fillRect(x, base - bh, bw, 2);
        for (let i = 0; i < 24; i++) {
          const px = x + 6 + (i % 5) * 11, py = base - bh + 9 + Math.floor(i / 5) * 12;
          if (px > x + bw - 9 || py > base - 4 || lit[i] < 0.52) continue;
          ctx.fillStyle = lit[i] > 0.93 ? "#ffcf85" : "rgba(255,150,60,0.55)";
          ctx.fillRect(px, py, 4, 6);
        }
      }
      const soil = ctx.createLinearGradient(0, base - 2, 0, h);
      soil.addColorStop(0, "#070d0e");
      soil.addColorStop(0.3, "rgba(7,13,14,0.9)");
      soil.addColorStop(1, "rgba(7,13,14,0)");
      ctx.fillStyle = soil;
      ctx.beginPath();
      ctx.moveTo(-20, h + 20);
      for (let x = -20; x <= w + 40; x += 22) ctx.lineTo(x, base - 5 + Math.sin(x * 0.021) * 4 + Math.sin(x * 0.087 + 2) * 2.5 + ((x * 7919) % 13) * 0.4);
      ctx.lineTo(w + 40, h + 20);
      ctx.fill();

      // The meteors, each with its tail.
      ctx.globalCompositeOperation = "lighter";
      for (const k of g.rocks) {
        const v = Math.hypot(k.vx, k.vy), ux = -k.vx / v, uy = -k.vy / v, L = k.r * 6.5, tail = ctx.createLinearGradient(k.x, k.y, k.x + ux * L, k.y + uy * L);
        tail.addColorStop(0, "rgba(255,170,70,0.85)");
        tail.addColorStop(0.35, "rgba(255,80,16,0.42)");
        tail.addColorStop(1, "rgba(255,50,5,0)");
        ctx.fillStyle = tail;
        ctx.beginPath();
        ctx.moveTo(k.x - uy * k.r * 0.95, k.y + ux * k.r * 0.95);
        ctx.quadraticCurveTo(k.x + ux * L * 0.35 - uy * k.r * 0.7, k.y + uy * L * 0.35 + ux * k.r * 0.7, k.x + ux * L, k.y + uy * L);
        ctx.quadraticCurveTo(k.x + ux * L * 0.35 + uy * k.r * 0.7, k.y + uy * L * 0.35 - ux * k.r * 0.7, k.x + uy * k.r * 0.95, k.y - ux * k.r * 0.95);
        ctx.arc(k.x, k.y, k.r, 0, 6.28);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
      g.rocks = g.rocks.filter((k) => {
        k.x += k.vx * dt; k.y += k.vy * dt; k.turn += k.spin * dt;
        const img = looks[k.look];
        if (img.complete && img.naturalWidth) {
          const s = (k.r * 2.35) / Math.max(img.naturalWidth, img.naturalHeight);
          ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(k.turn);
          ctx.drawImage(img, (-img.naturalWidth * s) / 2, (-img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
          ctx.restore();
        }
        if (k.y < base - 14) return true;
        burst(k.x, base - 6, 34, 260);
        g.shake = 1;
        if (g.playing) {
          setLives(--g.lives);
          if (g.lives <= 0) { g.playing = false; setRound("over"); setBest((n) => Math.max(n, g.score)); }
        }
        return false;
      });

      // Igno on his rock, and the fire leaving his hand.
      const from = hand(), tall = Math.min(170, h * 0.38);
      if (igno.complete && igno.naturalWidth) {
        const iw = (tall * igno.naturalWidth) / igno.naturalHeight, ix = from.x - iw * 0.86, iy = base - tall + 5 + Math.sin(t * 2) * 1.5;
        ctx.drawImage(igno, ix, iy, iw, tall);
      }
      ctx.globalCompositeOperation = "lighter";
      g.bolts = g.bolts.filter((q) => {
        q.life += dt / 0.24;
        if (q.life >= 1) return false;
        const fade = 1 - q.life;
        for (const [lw, col] of [[11, `rgba(255,90,20,${0.35 * fade})`], [4, `rgba(255,190,90,${0.9 * fade})`]] as const) {
          ctx.strokeStyle = col; ctx.lineWidth = lw * fade; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(from.x, from.y);
          for (let i = 1; i <= 6; i++) { const u = i / 6, wob = i < 6 ? Math.sin(i * 5.1 + t * 40) * 6 : 0; ctx.lineTo(from.x + (q.x - from.x) * u + wob, from.y + (q.y - from.y) * u + wob); }
          ctx.stroke();
        }
        ctx.strokeStyle = `rgba(255,200,120,${fade})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(q.x, q.y, 8 + q.life * 30, 0, 6.28); ctx.stroke();
        return true;
      });
      ctx.globalCompositeOperation = "source-over";
      g.bits = g.bits.filter((q) => {
        q.life += dt; q.vy += 420 * dt; q.x += q.vx * dt; q.y += q.vy * dt;
        const k = 1 - q.life / q.max;
        if (k <= 0) return false;
        ctx.fillStyle = q.hot ? (k > 0.6 ? "#ffd07a" : k > 0.3 ? "#ff7a2f" : "#a52c0e") : "#26302f";
        ctx.beginPath(); ctx.arc(q.x, q.y, q.r * k, 0, 6.28); ctx.fill();
        return true;
      });
      if (g.playing && g.aim.keys) {
        const x = g.aim.x * w, y = g.aim.y * h;
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x, y, 16, 0, 6.28); ctx.moveTo(x - 24, y); ctx.lineTo(x - 9, y); ctx.moveTo(x + 9, y); ctx.lineTo(x + 24, y); ctx.moveTo(x, y - 24); ctx.lineTo(x, y - 9); ctx.moveTo(x, y + 9); ctx.lineTo(x, y + 24); ctx.stroke();
      }
      ctx.restore();
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [on, calm]);

  const press = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    game.current.aim.keys = false;
    game.current.fire(e.clientX - r.left, e.clientY - r.top);
  };
  const keys = (e: KeyboardEvent) => {
    const g = game.current, step = { ArrowLeft: [-0.035, 0], ArrowRight: [0.035, 0], ArrowUp: [0, -0.06], ArrowDown: [0, 0.06] }[e.key];
    if (!g.playing || (!step && e.key !== " ")) return;
    e.preventDefault();
    g.aim.keys = true;
    if (step) { g.aim.x = Math.min(0.98, Math.max(0.02, g.aim.x + step[0])); g.aim.y = Math.min(0.9, Math.max(0.04, g.aim.y + step[1])); }
    else g.fire(g.aim.x * canvas.current!.clientWidth, g.aim.y * canvas.current!.clientHeight);
  };
  const playing = round === "playing";

  return (
    <div ref={box} className="relative">
      <canvas ref={canvas} tabIndex={playing ? 0 : -1} onPointerDown={press} onKeyDown={keys} data-solid aria-label="Meteor Night. Arrow keys aim, space throws fire." className={`block h-[clamp(470px,66vh,640px)] w-full outline-none ${playing ? "cursor-crosshair touch-manipulation" : ""}`} />
      <div className="pointer-events-none absolute inset-x-0 top-0">
        <div className="wrap">
          <div className={`transition-opacity duration-300 ${playing ? "opacity-0" : ""}`} aria-hidden={playing}>
            <h2 className="title"><StoneText>Meteor *Night*</StoneText></h2>
            <p className="lead mt-3 max-w-[40ch]">The sky is coming down on campus. Press a meteor and Igno burns it out of the air. Three hits and it's over.</p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button className="btn stone btn-molten" onClick={start} disabled={playing} tabIndex={playing ? -1 : 0}>{round === "over" ? <><RotateCcw size={16} aria-hidden="true" /> Play again</> : <><Play size={16} fill="currentColor" aria-hidden="true" /> Play</>}</button>
              <p role="status" className="font-semibold">{round === "over" && (score ? `You burned ${score}${score === best ? ". Your best!" : `. Your best is ${best}.`}` : "They all got through. Try again!")}</p>
            </div>
          </div>
        </div>
        {playing && (
          <div className="wrap absolute inset-x-0 top-0 flex items-center justify-between" aria-hidden="true">
            <p className="clock-num text-4xl"><span className="heated">{score}</span></p>
            <p className="flex gap-2">{[1, 2, 3].map((n) => <Heart key={n} size={24} className={`transition-all duration-300 ${n <= lives ? "fill-flame text-flame" : "scale-90 text-white/35"}`} />)}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MeteorNight;

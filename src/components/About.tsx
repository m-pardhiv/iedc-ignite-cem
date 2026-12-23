import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import Reveal from "@/components/Reveal";
import Emblem from "@/components/fest/Emblem";
import { Match } from "@/components/fest/Match";
import { useOnScreen } from "@/lib/useOnScreen";

const ease = [0.16, 1, 0.3, 1] as const;

/** 02: two rockets on their pads. */
const Rockets = ({ go }: { go: number }) => (
  <div className="flex h-full items-end justify-center gap-10 pb-3">
    {[0, 1].map((i) => (
      <div key={i} className="relative flex flex-col items-center">
        <motion.div
          key={go}
          initial={{ y: go ? 0 : 90, opacity: go ? 1 : 0 }}
          animate={go ? { y: [0, 6, -230, -230, 0], opacity: [1, 1, 0, 0, 1] } : { y: 0, opacity: 1 }}
          transition={go ? { duration: 2.1, times: [0, 0.12, 0.45, 0.5, 1], ease: "easeInOut", delay: i * 0.16 } : { duration: 0.9, delay: 0.15 + i * 0.12, ease }}
        >
          <Emblem name="rocket" colors={["#F7F9F8", "#FF7A2F", "#0F3D4A"]} className="h-24 w-24" />
        </motion.div>
        <span className="mt-1 h-[3px] w-20 rounded-full bg-gold/70" />
      </div>
    ))}
  </div>
);

/** ₹50k+: ten coins of five thousand. */
const Coins = ({ go }: { go: number }) => (
  <div className="flex h-full items-end justify-center gap-3 pb-4 sm:gap-5">
    {[2, 4, 3, 1].map((n, pile) => (
      <div key={pile} className="relative w-[58px] sm:w-[70px]" style={{ height: 26 + n * 13 }}>
        {Array.from({ length: n }, (_, i) => (
          <motion.svg
            key={`${go}-${i}`} viewBox="0 0 70 36" className="absolute inset-x-0 w-full" style={{ bottom: i * 13, zIndex: i }}
            initial={{ y: -150 - i * 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
            transition={{ y: { type: "spring", stiffness: 260, damping: 19, delay: pile * 0.07 + i * 0.09 }, opacity: { duration: 0.15, delay: pile * 0.07 + i * 0.09 } }}
          >
            <path d="M1 13 V22 A34 12.5 0 0 0 69 22 V13Z" fill="#C97B1E" />
            <ellipse cx="35" cy="13" rx="34" ry="12.5" fill="#FFB347" />
            <ellipse cx="35" cy="13" rx="26" ry="9" fill="none" stroke="#C97B1E" strokeWidth="1.6" />
            <text x="35" y="17.5" textAnchor="middle" fontSize="13" fontWeight="700" fill="#8A4E0C">₹</text>
          </motion.svg>
        ))}
      </div>
    ))}
  </div>
);

/** 85%: seventeen of twenty matches catch. */
const Matches = ({ go }: { go: number }) => {
  const [lit, setLit] = useState(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) { setLit(17); return; }
    setLit(0);
    let n = 0;
    const t = window.setInterval(() => {
      setLit(++n);
      if (n >= 17) window.clearInterval(t);
    }, 75);
    return () => window.clearInterval(t);
  }, [go, reduced]);
  return (
    <div className="flex h-full items-end justify-between px-1 pb-4">
      {Array.from({ length: 20 }, (_, i) => (
        <span key={i} className="block w-[clamp(6px,1.5%,11px)]" style={{ transform: `rotate(${((i * 37) % 5) - 2}deg)`, opacity: i < 17 ? 1 : 0.4 }}>
          <Match lit={i < lit} className="block w-full" />
        </span>
      ))}
    </div>
  );
};

/** 50+: fifty partners. The ones near your pointer link up. */
const Network = ({ on }: { on: boolean }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const el = ref.current, g = el?.getContext("2d");
    if (!el || !g || !on) return;
    const dpr = Math.min(devicePixelRatio, 2), w = el.clientWidth, h = el.clientHeight;
    el.width = w * dpr;
    el.height = h * dpr;
    g.scale(dpr, dpr);
    const dots = Array.from({ length: 50 }, (_, i) => {
      const a = i * 2.39996, r = Math.sqrt((i + 0.5) / 50);
      return { x: w / 2 + Math.cos(a) * r * w * 0.46, y: h / 2 + Math.sin(a) * r * h * 0.42, p: i * 1.3 };
    });
    const at = { x: w * 0.5, y: h * 0.5 }, to = { ...at };
    let hover = false, raf = 0;
    const track = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      to.x = e.clientX - r.left;
      to.y = e.clientY - r.top;
      hover = to.x > -20 && to.x < w + 20 && to.y > -60 && to.y < h + 60;
    };
    window.addEventListener("pointermove", track, { passive: true });
    window.addEventListener("pointerdown", track, { passive: true });
    const draw = (now: number) => {
      const t = now / 1000;
      if (!hover) { to.x = w / 2 + Math.cos(t * 0.5) * w * 0.3; to.y = h / 2 + Math.sin(t * 0.8) * h * 0.25; }
      at.x += (to.x - at.x) * 0.09;
      at.y += (to.y - at.y) * 0.09;
      g.clearRect(0, 0, w, h);
      const pos = dots.map((d) => ({ x: d.x + Math.sin(t * 0.7 + d.p) * 3, y: d.y + Math.cos(t * 0.6 + d.p) * 3 }));
      const near = pos.map((d) => Math.max(0, 1 - Math.hypot(d.x - at.x, d.y - at.y) / 105));
      g.lineWidth = 1.2;
      for (let i = 0; i < 50; i++) for (let j = i + 1; j < 50; j++) {
        const k = Math.min(near[i], near[j]);
        if (k <= 0 || Math.hypot(pos[i].x - pos[j].x, pos[i].y - pos[j].y) > 72) continue;
        g.strokeStyle = `rgba(255,179,71,${k * 0.8})`;
        g.beginPath();
        g.moveTo(pos[i].x, pos[i].y);
        g.lineTo(pos[j].x, pos[j].y);
        g.stroke();
      }
      pos.forEach((d, i) => {
        g.fillStyle = near[i] > 0.05 ? "#FFB347" : "#5F98A6";
        g.beginPath();
        g.arc(d.x, d.y, 3 + near[i] * 2.4, 0, 6.2832);
        g.fill();
      });
      if (!reduced) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", track);
      window.removeEventListener("pointerdown", track);
    };
  }, [on, reduced]);
  return <canvas ref={ref} className="h-full w-full" />;
};

const stats: { value: string; label: string; wide: boolean; art: (go: number, on: boolean) => ReactNode }[] = [
  { value: "02", label: "Startups Incubated", wide: false, art: (go) => <Rockets go={go} /> },
  { value: "₹50k+", label: "Funding Facilitated", wide: true, art: (go) => <Coins go={go} /> },
  { value: "85%", label: "Success Rate", wide: true, art: (go) => <Matches go={go} /> },
  { value: "50+", label: "Industry Partners", wide: false, art: (_, on) => <Network on={on} /> },
];

/** A number you can see: each tile draws its own figure, and plays it again when pressed or pointed at. */
const Tile = ({ stat }: { stat: (typeof stats)[number] }) => {
  const ref = useRef<HTMLLIElement>(null);
  const [go, setGo] = useState(0);
  const [seen, setSeen] = useState(false);
  const on = useOnScreen(ref, "-12% 0px");
  const last = useRef(0);
  useEffect(() => { if (on) setSeen(true); }, [on]);
  const again = () => {
    if (performance.now() - last.current < 2200) return; // let it finish
    last.current = performance.now();
    setGo((n) => n + 1);
  };
  return (
    <li
      ref={ref}
      onPointerEnter={(e) => e.pointerType === "mouse" && again()}
      onClick={again}
      className={`relative flex flex-col overflow-hidden rounded-[14px] bg-petrol p-6 transition-colors duration-500 hover:bg-[#13495a] md:p-7 ${stat.wide ? "md:col-span-7" : "md:col-span-5"}`}
    >
      <div className="h-[168px]" aria-hidden="true">{seen && stat.art(go, on)}</div>
      <p className="display mt-5 text-[2.25rem] leading-none">{stat.value}</p>
      <p className="mt-1.5 text-[0.9375rem] text-white/80">{stat.label}</p>
    </li>
  );
};

const About = () => (
  <section id="about" className="section bg-ink text-white">
    <div className="wrap">
      <Reveal className="grid gap-x-10 gap-y-5 lg:grid-cols-[1fr_1.25fr] lg:gap-x-8">
        <div>
          <p className="font-semibold text-white/75">Who We Are</p>
          <h2 className="title mt-2 max-w-[15ch]">Driving Real Impact for Student Founders</h2>
        </div>
        <p className="lede text-white/80 lg:pt-8">
          Since our inception, IEDC has been at the forefront of promoting
          entrepreneurship and innovation at College of Engineering Muttathara.
          We bridge the gap between academic learning and real-world business
          challenges — ensuring students are equipped to launch ventures that matter.
        </p>
      </Reveal>
      <ul className="mt-12 grid gap-4 md:grid-cols-12">
        {stats.map((s) => <Tile key={s.label} stat={s} />)}
      </ul>
    </div>
  </section>
);

export default About;

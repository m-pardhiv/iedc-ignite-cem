import { lazy, Suspense, useCallback, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, FlipVertical2, Hand, Lightbulb, RotateCcw, RotateCw, Rocket, X } from "lucide-react";
import ignoWave from "@/assets/igno/wave.webp";
import { getFestStatus } from "@/lib/festData";
import { canRender3D } from "@/lib/webgl";
import { useOnScreen } from "@/lib/useOnScreen";
import type { StageHandle } from "@/components/three/LandingScene";
import type { IgnoMove } from "@/components/three/ignoRig";
import { grip } from "@/components/three/world/grip";
import StrikeStrip from "@/components/fest/StrikeStrip";
import FestGuest from "./FestGuest";
import { ideas } from "./ideas";
import "./landing.css";

const LandingScene = lazy(() => import("@/components/three/LandingScene"));
const SEEN = "iedc-stage-seen";
/** Igno stands between the two, in the place of "Ignite". */
const WORDS = ["IEDC", "CEM"];

const MOVES: { move: IgnoMove; label: string; icon: typeof Hand }[] = [
  { move: "spin", label: "Spin", icon: RotateCw },
  { move: "flip", label: "Flip", icon: FlipVertical2 },
  { move: "wave", label: "Wave", icon: Hand },
];

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * The top of the site, and IEDC's own. Igno sprints in, takes off over the
 * camera and lands hard enough to set the land alight. The fest is only
 * visiting: its panel and match go once it is over (see FestGuest).
 */
const Landing = () => {
  const ref = useRef<HTMLElement>(null);
  const stage = useRef<StageHandle | null>(null);
  const bulbLabel = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const onScreen = useOnScreen(ref);
  const [has3D] = useState(canRender3D);
  const [intro] = useState(() => !reduced && !sessionStorage.getItem(SEEN));
  const [settled, setSettled] = useState(false);
  const [idea, setIdea] = useState(-1);
  const next = useRef(Math.floor(Math.random() * ideas.length));
  const festOver = getFestStatus().phase === "after";

  const onImpact = useCallback(() => {
    const bar = document.querySelector("header > div");
    bar?.classList.remove("header-knock");
    requestAnimationFrame(() => bar?.classList.add("header-knock"));
  }, []);
  const onSettled = useCallback(() => {
    sessionStorage.setItem(SEEN, "1");
    setSettled(true);
  }, []);
  const think = useCallback(() => {
    next.current = (next.current + 1) % ideas.length;
    setIdea(next.current);
    stage.current?.flare();
  }, []);

  /** Dragging empty space looks around. Up and down still scrolls on a phone. */
  const lookAround = (e: ReactPointerEvent) => {
    if (grip.held || !settled || e.button !== 0) return;
    const from = e.clientX;
    const move = (ev: PointerEvent) => stage.current?.look(Math.max(-1, Math.min(1, ((from - ev.clientX) / innerWidth) * 1.6)));
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      stage.current?.look(0);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const appear = { initial: false, animate: { opacity: settled ? 1 : 0, y: settled ? 0 : 12, pointerEvents: settled ? "auto" : "none" }, transition: { duration: 0.6, ease: EASE } } as const;

  const card = idea >= 0 && (
    <div key={idea} className="landing-glass landing-idea pointer-events-auto rounded-[20px] p-4 pr-3 lg:w-[250px]">
      <div className="flex items-start gap-2">
        <p className="flex-1 text-[0.9375rem] font-medium leading-snug" aria-live="polite">{ideas[idea]}</p>
        <button onClick={() => setIdea(-1)} aria-label="Close the idea" className="-mr-1 -mt-2 grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/75 transition-colors hover:bg-white/10 hover:text-white"><X size={16} /></button>
      </div>
      <div className="mt-2.5 flex items-center gap-1 text-sm font-semibold">
        <button onClick={think} className="-ml-3 min-h-[40px] rounded-full px-3 transition-colors hover:bg-white/10">Another</button>
        <Link to="/#contact" className="min-h-[40px] content-center rounded-full px-3 text-gold transition-colors hover:bg-white/10">Build it with us</Link>
      </div>
    </div>
  );

  return (
    <section ref={ref} id="home" aria-label="IEDC CEM" className="relative flex h-[100svh] min-h-[700px] lg:min-h-[640px] flex-col overflow-hidden bg-[#06212A] text-white">
      <div className="relative min-h-0 flex-1">
        <div className="absolute inset-0" onPointerDown={lookAround}>
          {has3D ? (
            <Suspense>
              <LandingScene words={WORDS} intro={intro} handle={stage} active={onScreen} onImpact={onImpact} onSettled={onSettled} onBulb={think} bulbLabel={bulbLabel} copy={copy} />
            </Suspense>
          ) : (
            <div className="stage-bg h-full"><img src={ignoWave} alt="Igno, the IEDC flame mascot" className="mx-auto h-[62%] pt-24" /></div>
          )}
        </div>

        {has3D && (
          <motion.div {...appear} className="pointer-events-none absolute left-0 top-0 z-10">
            <div ref={bulbLabel} className="absolute left-0 top-0 w-max">
              {idea < 0 ? (
                <button onClick={think} className="landing-glass pointer-events-auto flex h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-colors hover:bg-flame hover:text-ink">
                  <Lightbulb size={15} /> <span className="hidden lg:inline">Need an idea?</span><span className="lg:hidden">Idea?</span>
                </button>
              ) : (
                <div className="hidden lg:block">{card}</div>
              )}
            </div>
          </motion.div>
        )}

        <div className="landing-shade pointer-events-none absolute inset-x-0 bottom-0 h-[52%] lg:h-full" aria-hidden="true" />
        <div ref={copy} className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto flex max-w-[1760px] flex-col gap-5 px-6 pb-5 lg:flex-row lg:items-end lg:justify-between lg:gap-8 lg:px-[4.2vw] lg:pb-9">
          {/* On a phone the idea opens here, clear of Igno's face. */}
          <div className="absolute inset-x-6 bottom-full mb-1 sm:right-auto sm:w-[340px] lg:hidden">{card}</div>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.35, ease: EASE }}>
            <h1 className="display text-[clamp(1.75rem,7.6vw,2.4rem)] leading-[1.06] lg:text-[clamp(2.1rem,2.9vw,3.1rem)]">
              <span className="sr-only">IEDC CEM. </span>Ideas deserve<br />to become <span className="text-flame">reality.</span>
            </h1>
            <p className="mt-2.5 max-w-[34ch] text-[0.9375rem] leading-relaxed text-white/85 lg:text-base">A space for innovators, creators and future entrepreneurs.</p>
            <div className="pointer-events-auto mt-4 flex gap-2.5 lg:mt-5">
              <Link to="/#intro" className="btn btn-flame">Explore IEDC <ArrowRight size={16} /></Link>
              <Link to="/#events" className="btn btn-line">See our events</Link>
            </div>
          </motion.div>

          {has3D && (
            <motion.div {...appear} className="landing-glass absolute inset-x-0 bottom-9 mx-auto hidden w-max items-center gap-1 rounded-full p-1 xl:flex" role="group" aria-label="Play with Igno">
              <button onClick={() => stage.current?.fly()} className="flex h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium text-white/90 transition-colors hover:bg-flame hover:text-ink">
                <Rocket size={15} /> Fly
              </button>
              {MOVES.map(({ move, label, icon: Icon }) => (
                <button key={move} onClick={() => stage.current?.move(move)} className="flex h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium text-white/90 transition-colors hover:bg-flame hover:text-ink">
                  <Icon size={15} /> {label}
                </button>
              ))}
              {!reduced && (
                <button onClick={() => stage.current?.replay()} aria-label="Replay the entrance" title="Replay the entrance" className="grid h-10 w-10 place-items-center rounded-full text-white/90 transition-colors hover:bg-white hover:text-ink">
                  <RotateCcw size={15} />
                </button>
              )}
            </motion.div>
          )}

          <FestGuest />
        </div>
      </div>

      {!festOver && <StrikeStrip onDraw={(v) => stage.current?.kindle(v)} />}
    </section>
  );
};

export default Landing;

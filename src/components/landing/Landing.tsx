import { lazy, Suspense, useCallback, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, FlipVertical2, Hand, Lightbulb, RotateCcw, RotateCw, Rocket, X } from "lucide-react";
import ignoWave from "@/assets/igno/wave.webp";
import { getFestStatus } from "@/lib/festData";
import { canRender3D } from "@/lib/webgl";
import { sceneMargin, useOnScreen } from "@/lib/useOnScreen";
import { useWide } from "@/lib/useWide";
import type { StageHandle } from "@/components/three/LandingScene";
import type { IgnoMove } from "@/components/three/ignoRig";
import { grip } from "@/components/three/world/grip";
import StrikeStrip from "@/components/fest/StrikeStrip";
import StoneText from "@/components/lava/StoneText";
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
const rise = { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, delay: 0.35, ease: EASE } };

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
  const wide = useWide();
  const onScreen = useOnScreen(ref, sceneMargin("-5% 0px"));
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
    <div key={idea} className="landing-glass landing-idea pointer-events-auto rounded-[20px] p-3 pb-0.5 pl-4 pt-2.5 lg:w-[250px] lg:p-4 lg:pr-3">
      <div className="flex items-start gap-2">
        <p className="flex-1 text-sm font-medium leading-snug lg:text-[0.9375rem]" aria-live="polite">{ideas[idea]}</p>
        <button onClick={() => setIdea(-1)} aria-label="Close the idea" className="-mr-1 -mt-2 grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/75 transition-colors hover:bg-white/10 hover:text-white"><X size={16} /></button>
      </div>
      <div className="flex items-center gap-1 text-sm font-semibold lg:mt-2.5">
        <button onClick={think} className="-ml-3 min-h-[36px] lg:min-h-[40px] rounded-full px-3 transition-colors hover:bg-white/10">Another</button>
        <Link to="/#contact" className="min-h-[36px] content-center lg:min-h-[40px] rounded-full px-3 text-gold transition-colors hover:bg-white/10">Build it with us</Link>
      </div>
    </div>
  );

  const plays = [
    { label: "Fly", icon: Rocket, run: () => stage.current?.fly() },
    ...MOVES.map(({ move, label, icon }) => ({ label, icon, run: () => stage.current?.move(move) })),
    ...(reduced ? [] : [{ label: "Replay the entrance", icon: RotateCcw, run: () => stage.current?.replay() }]),
  ];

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
            {/* The scene shows it once it has put it under the bulb. */}
            <div ref={bulbLabel} className="invisible absolute left-0 top-0 w-max">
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

        {/* On a phone the idea opens over Igno's head, between the bulb and his buttons. */}
        <div className="pointer-events-none absolute left-[13%] right-[64px] top-[64px] z-20 sm:left-1/2 sm:right-auto sm:w-[340px] sm:-translate-x-1/2 lg:hidden">{card}</div>
        {has3D && (
          <motion.div {...appear} className="landing-glass absolute right-3 top-[72px] z-10 flex w-max flex-col rounded-full p-0.5 lg:hidden" role="group" aria-label="Play with Igno">
            {plays.map(({ label, icon: Icon, run }) => (
              <button key={label} onClick={run} aria-label={label} className="grid h-10 w-10 place-items-center rounded-full text-white/90 transition-colors active:bg-flame active:text-ink"><Icon size={17} /></button>
            ))}
          </motion.div>
        )}

        <div className="landing-shade pointer-events-none absolute inset-x-0 bottom-0 h-[52%] lg:h-full" aria-hidden="true" />
        <div ref={copy} className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto flex max-w-[1760px] flex-col gap-5 px-6 pb-5 lg:flex-row lg:items-end lg:justify-between lg:gap-8 lg:px-[4.2vw] lg:pb-9">
          <motion.div {...rise}>
            <h1 className="text-[clamp(1.75rem,7.6vw,2.4rem)] leading-[1.06] lg:text-[clamp(2.1rem,2.9vw,3.1rem)]">
              <span className="sr-only">IEDC CEM. </span><StoneText>{"Ideas deserve\nto become *reality.*"}</StoneText>
            </h1>
            <p className="mt-4 max-w-[34ch] text-[0.9375rem] leading-relaxed text-[#F3E8DC]/90 lg:text-base">A space for innovators, creators and future entrepreneurs.</p>
          </motion.div>
          {/* On a wide screen these stand right under "Enter the fest", edge to edge with it. */}
          <motion.div {...rise} className="pointer-events-auto -mt-1 flex gap-4 lg:mr-8 lg:mt-0 lg:w-[252px] lg:flex-col lg:gap-5">
            <Link to="/#intro" className="btn stone stone-molten stone-wide lg:min-h-[52px]">Explore IEDC <ArrowRight size={16} /></Link>
            <Link to="/#events" className="btn stone stone-dark lg:min-h-[52px]">See our events</Link>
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

          {!wide && <FestGuest />}
        </div>
        {/* On a wide screen the fest hangs in the sky among the rocks. Once it is over, that corner is just sky again. */}
        {wide && <div className="fest-sky pointer-events-none absolute inset-x-0 top-[84px] mx-auto flex max-w-[1760px] justify-end px-[4.2vw]"><FestGuest /></div>}
      </div>

      {!festOver && <StrikeStrip onDraw={(v) => stage.current?.kindle(v)} />}
    </section>
  );
};

export default Landing;

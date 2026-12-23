import { lazy, Suspense, useCallback, useRef, useState, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, FlipVertical2, Hand, RotateCcw, RotateCw, Rocket } from "lucide-react";
import ignoWave from "@/assets/igno/wave.webp";
import { fest, festDates, festMonthYear, getFestStatus } from "@/lib/festData";
import { canRender3D } from "@/lib/webgl";
import { useOnScreen } from "@/lib/useOnScreen";
import type { StageHandle } from "@/components/three/LandingScene";
import type { IgnoMove } from "@/components/three/ignoRig";
import StrikeStrip from "./StrikeStrip";
import { useStrike } from "./StrikeTransition";

const LandingScene = lazy(() => import("@/components/three/LandingScene"));
const SEEN = "iedc-stage-seen";

const MOVES: { move: IgnoMove; label: string; icon: typeof Hand }[] = [
  { move: "spin", label: "Spin", icon: RotateCw },
  { move: "flip", label: "Flip", icon: FlipVertical2 },
  { move: "wave", label: "Wave", icon: Hand },
];

/**
 * The landing stage. Igno sprints in, takes off over the camera and comes down
 * in a superhero landing that throws up the fest lettering. Text and buttons
 * are usable throughout.
 */
const FestBanner = () => {
  const ref = useRef<HTMLElement>(null);
  const stage = useRef<StageHandle | null>(null);
  const strike = useStrike();
  const reduced = useReducedMotion();
  const onScreen = useOnScreen(ref);
  const [has3D] = useState(canRender3D);
  const [intro] = useState(() => !reduced && !sessionStorage.getItem(SEEN));
  const [settled, setSettled] = useState(false);
  const status = getFestStatus();

  const onImpact = useCallback(() => {
    const bar = document.querySelector("header > div");
    bar?.classList.remove("header-knock");
    requestAnimationFrame(() => bar?.classList.add("header-knock"));
  }, []);
  const onSettled = useCallback(() => {
    sessionStorage.setItem(SEEN, "1");
    setSettled(true);
  }, []);

  const enter = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    const box = e.currentTarget.getBoundingClientRect();
    strike({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
  };

  return (
    <section ref={ref} id="home" aria-label={`${fest.name}, ${festDates}`} className="relative flex h-[100svh] min-h-[600px] flex-col overflow-hidden bg-[#06212A] text-white">
      <h1 className={has3D ? "sr-only" : "wrap relative z-10 pt-[22svh] text-5xl md:pt-[30svh] md:text-7xl"}><span className={has3D ? "" : "block md:max-w-[560px]"}>{fest.name}</span></h1>

      <div className="relative min-h-0 flex-1">
        <div className="absolute inset-x-0 top-0 bottom-[150px] md:bottom-0">
          {has3D ? (
            <Suspense>
              <LandingScene words={fest.letters} intro={intro} handle={stage} active={onScreen} onImpact={onImpact} onSettled={onSettled} />
            </Suspense>
          ) : (
            <img src={ignoWave} alt="Igno, the IEDC flame mascot" className="absolute bottom-[34%] right-[6%] h-[38%] md:-top-[22svh] md:bottom-auto md:right-[14%] md:h-[68svh]" />
          )}
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0">
          <div className="wrap flex flex-col items-start justify-between gap-4 pb-6 md:flex-row md:items-end md:pb-8">
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}>
              <p className="display text-xl md:text-2xl">{festDates} {festMonthYear.split(" ")[1]}</p>
              <p className="mt-1 text-[0.9375rem] text-white/75">{fest.venue}{status.phase === "before" && `, ${status.daysLeft === 1 ? "tomorrow" : `in ${status.daysLeft} days`}`}</p>
              <div className="pointer-events-auto mt-4 flex gap-2.5">
                <Link to="/fest" onClick={enter} className="btn btn-flame">Enter the fest <ArrowRight size={16} /></Link>
                <Link to="/fest/register" className="btn btn-line">Register</Link>
              </div>
            </motion.div>

            {has3D && (
              <motion.div
                className="hidden items-center gap-1 rounded-full bg-white/[0.07] p-1 backdrop-blur-md md:flex"
                role="group"
                aria-label="Play with Igno"
                initial={false}
                animate={{ opacity: settled ? 1 : 0, y: settled ? 0 : 12, pointerEvents: settled ? "auto" : "none" }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              >
                <button onClick={() => stage.current?.fly()} className="flex h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium text-white/85 transition-colors hover:bg-[#FF7A2F] hover:text-[#06212A]">
                  <Rocket size={15} /> Fly
                </button>
                {MOVES.map(({ move, label, icon: Icon }) => (
                  <button key={move} onClick={() => stage.current?.move(move)} className="flex h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium text-white/85 transition-colors hover:bg-[#FF7A2F] hover:text-[#06212A]">
                    <Icon size={15} /> {label}
                  </button>
                ))}
                {!reduced && (
                  <button onClick={() => stage.current?.replay()} aria-label="Replay the entrance" title="Replay the entrance" className="grid h-10 w-10 place-items-center rounded-full text-white/85 transition-colors hover:bg-white hover:text-[#06212A]">
                    <RotateCcw size={15} />
                  </button>
                )}
              </motion.div>
            )}
          </div>
        </div>
      </div>

      <StrikeStrip />
    </section>
  );
};

export default FestBanner;

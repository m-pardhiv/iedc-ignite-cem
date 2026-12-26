import StoneText from "@/components/lava/StoneText";
import { lazy, Suspense, useCallback, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import EmberField from "@/components/EmberField";
import Reveal from "@/components/Reveal";
import LandingPad from "@/components/flight/LandingPad";
import type { GalleryHandle } from "@/components/three/GalleryScene";
import { useSite } from "@/lib/siteContent";
import { sceneMargin, useOnScreen } from "@/lib/useOnScreen";
import { canRender3D } from "@/lib/webgl";
import CatchGame, { type Round } from "./CatchGame";
import PhotoStage from "./PhotoStage";

const GalleryScene = lazy(() => import("@/components/three/GalleryScene"));

const BEST = "iedc-ideas-best";
const readBest = () => { try { return Number(localStorage.getItem(BEST)) || 0; } catch { return 0; } };

/** A handful of the best photos on the stage, a game with Igno on one side and a camera that picks a photo on the other. */
const HomeGallery = ({ title, id }: { /** As in StoneText: *stars* round the bright word. */ title: string; id?: string }) => {
  const { highlights } = useSite();
  const calm = !!useReducedMotion();
  const [has3D] = useState(canRender3D);
  const area = useRef<HTMLDivElement>(null), field = useRef<HTMLDivElement>(null), spot = useRef<HTMLSpanElement>(null);
  const scene = useRef<GalleryHandle | null>(null), shuffle = useRef<(() => void) | null>(null);
  const aim = useRef<{ x: number | null; dir: number }>({ x: null, dir: 0 });
  const running = useOnScreen(area, sceneMargin("-6% 0px"));

  const [ready, setReady] = useState(false);
  const [round, setRound] = useState<Round>("ready");
  const [score, setScore] = useState(0), [lives, setLives] = useState(3), [best, setBest] = useState(readBest);
  const points = useRef(0);
  const onReady = useCallback(() => setReady(true), []);
  const onScore = useCallback((n: number) => { points.current = n; setScore(n); }, []);
  const onEnd = useCallback(() => {
    setRound("over");
    setBest((old) => {
      const now = Math.max(old, points.current);
      try { localStorage.setItem(BEST, String(now)); } catch { /* private window: it just isn't kept */ }
      return now;
    });
  }, []);
  const start = () => {
    onScore(0);
    setLives(3);
    setRound("playing");
    scene.current?.start();
  };
  const snap = () => { scene.current?.snap(); shuffle.current?.(); };

  return (
    <section id={id} className="stage-bg section overflow-hidden [--gy:52%]">
      <EmberField count={18} />
      <div className={`wrap ${has3D ? "xl:!max-w-[min(1560px,calc(100vw-7.5rem))]" : ""}`}>
        <div className="relative mb-10">
          <Reveal className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="title title-lava max-sm:max-w-[9em]"><StoneText>{title}</StoneText></h2>
            <Link to="/gallery" className="btn btn-line">Open the gallery <ArrowRight size={16} /></Link>
          </Reveal>
          <LandingPad stop="gallery" className="!absolute bottom-0 right-0 [--u:0.29px] sm:!hidden" />
        </div>

        <div className={has3D ? "xl:grid xl:grid-cols-[250px_minmax(0,1fr)_250px] xl:items-start xl:gap-8" : ""}>
          <div className={has3D ? "photo-wings min-w-0 xl:order-2" : ""}><PhotoStage photos={highlights} shuffle={shuffle} /></div>

          {/* Below a wide screen the scene covers only these two, so there is less to draw. */}
          {has3D && (
            <div className="relative mt-12 grid gap-8 sm:grid-cols-2 xl:static xl:contents">
              <div ref={area} className="pointer-events-none absolute -inset-x-6 -bottom-16 top-0 z-10 xl:inset-0">
                <Suspense>
                  <GalleryScene active={running} onReady={onReady} handle={scene} area={area} field={field} spot={spot} aim={aim} onScore={onScore} onLives={setLives} onEnd={onEnd} calm={calm} />
                </Suspense>
              </div>
              <div className="min-w-0 xl:order-1"><CatchGame field={field} aim={aim} round={round} score={score} best={best} lives={lives} ready={ready} onStart={start} /></div>
              {/* On a phone it comes before the game, so the photo it changes is still in view. */}
              <div className="flex min-w-0 flex-col items-center max-sm:order-first xl:order-3">
                <button onClick={snap} className="group flex w-full max-w-[250px] flex-col items-center rounded-3xl" aria-label="Show a random photo">
                  <span ref={spot} className="block h-[210px] w-full" />
                  <span className="text-[0.9375rem] font-semibold transition-colors group-hover:text-gold">Press the camera for a surprise photo</span>
                </button>
                <LandingPad stop="gallery" className="mt-32 !hidden [--u:0.62px] sm:!block" />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default HomeGallery;

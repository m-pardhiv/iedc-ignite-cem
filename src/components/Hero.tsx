import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import EmberField from "@/components/EmberField";
import Reveal from "@/components/Reveal";
import type { ShapeHandle } from "@/components/three/ShapesScene";
import { canRender3D } from "@/lib/webgl";
import { useOnScreen } from "@/lib/useOnScreen";

const ShapesScene = lazy(() => import("@/components/three/ShapesScene"));
const pillars = ["Innovation", "Entrepreneurship", "Community"];

/** Three podiums from the landing stage. Pick one: the bulb lights up, the rocket takes off, the rings part and join. */
const Hero = () => {
  const stage = useRef<HTMLDivElement>(null);
  const act = useRef<ShapeHandle | null>(null);
  const near = useOnScreen(stage, "100px");
  const inView = useOnScreen(stage, "-35% 0px");
  const reduced = useReducedMotion();
  const [has3D] = useState(canRender3D);
  const [current, setCurrent] = useState(-1);
  const greeted = useRef(false);
  const pick = useCallback((i: number) => {
    greeted.current = true;
    setCurrent(i);
    act.current?.(i);
  }, []);

  // The bulb comes on by itself the first time you get here.
  useEffect(() => {
    if (!inView || greeted.current) return;
    const t = window.setTimeout(() => !greeted.current && pick(0), reduced ? 0 : 700);
    return () => window.clearTimeout(t);
  }, [inView, reduced, pick]);

  return (
    <section id="intro" className="stage-bg overflow-hidden pb-10 pt-24 [--gx:72%] [--gy:46%] md:pt-32">
      <EmberField />
      <div className="wrap grid items-center gap-12 lg:grid-cols-[1fr_1.25fr] lg:gap-8">
        <Reveal>
          <p className="font-semibold text-white/75">IEDC Ignite CEM</p>
          <h2 className="display mt-3 text-[clamp(2.1rem,4.2vw,3.25rem)] leading-[1.06]">Build the Future<br />From Here.</h2>
          <p className="lede mt-5 max-w-[46ch] text-white/80">
            Where innovative ideas become successful startups. Hackathons, mentorship, and real-world startup fuel for the{" "}
            <strong className="font-semibold text-white">next generation of founders.</strong>
          </p>
          <div className="mt-7 flex flex-wrap gap-2.5">
            <Link to="/#contact" className="btn btn-flame">Connect With Us <ArrowRight size={16} /></Link>
            <Link to="/#events" className="btn btn-line">Explore Events</Link>
          </div>
        </Reveal>

        <div ref={stage}>
          {has3D && (
            <div className="h-[270px] sm:h-[400px]">
              <Suspense><ShapesScene active={near} handle={act} current={current} onPick={pick} /></Suspense>
            </div>
          )}
          <ul className="grid grid-cols-3">
            {pillars.map((p, i) => (
              <li key={p} className="text-center">
                <button
                  onClick={() => pick(i)}
                  aria-pressed={current === i}
                  className={`min-h-[44px] rounded-full px-2 text-[0.8125rem] font-semibold transition-colors sm:px-5 sm:text-[0.9375rem] ${current === i ? "bg-white/[0.12] text-white" : "text-white/70 hover:text-white"}`}
                >
                  {p}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

export default Hero;

import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform } from "framer-motion";
import { FlatMatch } from "./Match";
import { useStrike } from "./StrikeTransition";

/** The striking surface along the foot of the landing stage, with a match to drag across it. */
const StrikeStrip = ({ onDraw }: {
  /** How far the match has been drawn, 0 to 1. */
  onDraw?: (progress: number) => void;
}) => {
  const track = useRef<HTMLDivElement>(null);
  const match = useRef<HTMLButtonElement>(null);
  const struck = useRef(false);
  const [lit, setLit] = useState(false);
  const [travel, setTravel] = useState(600);
  const x = useMotionValue(0);
  const reduced = useReducedMotion();
  const strike = useStrike();

  useEffect(() => {
    const measure = () => {
      if (track.current && match.current)
        setTravel(Math.max(120, track.current.clientWidth - match.current.offsetLeft * 2 - match.current.offsetWidth));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useMotionValueEvent(x, "change", (v) => !struck.current && onDraw?.(Math.min(0.6, Math.max(0, v / travel))));

  const hintOpacity = useTransform(x, [0, travel * 0.35], [1, 0]);
  const scorch = useTransform(x, (v) => `scaleX(${Math.min(1, Math.max(0, v / travel))})`);

  const ignite = () => {
    if (struck.current) return;
    struck.current = true;
    setLit(true);
    onDraw?.(1);
    window.setTimeout(() => {
      const box = match.current?.getBoundingClientRect();
      strike(box ? { x: box.right - 14, y: box.top + box.height / 2 - 14 } : { x: innerWidth / 2, y: innerHeight });
    }, reduced ? 0 : onDraw ? 620 : 280);
  };

  const swipe = () => {
    if (struck.current) return;
    if (reduced) return ignite();
    animate(x, travel * 0.72, { duration: 0.42, ease: [0.6, 0, 0.2, 1], onComplete: ignite });
  };

  return (
    <div className="striker relative z-20 border-t border-white/10">
      <div ref={track} className="relative mx-auto flex h-16 max-w-[1760px] items-center lg:px-[4.2vw]">
        <motion.span
          className="absolute inset-x-0 top-1/2 h-[3px] origin-left -translate-y-1/2 rounded-full bg-gradient-to-r from-transparent via-[#FF7A2F]/60 to-[#FFB347]"
          style={{ transform: scorch }}
          aria-hidden="true"
        />
        <motion.p className="pointer-events-none absolute right-6 text-sm text-white/75 lg:right-[4.2vw]" style={{ opacity: hintOpacity }}>
          Strike <span className="hidden sm:inline">the match </span>to enter the fest
        </motion.p>
        <motion.button
          ref={match}
          type="button"
          aria-label="Strike the match and open the fest page"
          drag="x"
          dragConstraints={{ left: 0, right: travel }}
          dragElastic={0.04}
          dragMomentum={false}
          style={{ x }}
          onDrag={() => x.get() > travel * 0.62 && ignite()}
          onDragEnd={() => !struck.current && animate(x, 0, { type: "spring", stiffness: 260, damping: 26 })}
          onTap={swipe}
          className="relative z-10 ml-6 w-[130px] lg:ml-0 rounded-md py-4 md:w-[170px]"
        >
          <span className={lit ? "block" : "match-nudge block"}><FlatMatch lit={lit} className="block w-full" /></span>
        </motion.button>
      </div>
    </div>
  );
};

export default StrikeStrip;

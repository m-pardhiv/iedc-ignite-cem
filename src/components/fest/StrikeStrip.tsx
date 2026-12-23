import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { FlatMatch } from "./Match";
import { useStrike } from "./StrikeTransition";

/** The striking surface along the foot of the landing stage, with a match to drag across it. */
const StrikeStrip = () => {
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
        setTravel(Math.max(120, track.current.clientWidth - match.current.offsetWidth));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const hintOpacity = useTransform(x, [0, travel * 0.35], [1, 0]);
  const scorch = useTransform(x, (v) => `scaleX(${Math.min(1, Math.max(0, v / travel))})`);

  const ignite = () => {
    if (struck.current) return;
    struck.current = true;
    setLit(true);
    window.setTimeout(() => {
      const box = match.current?.getBoundingClientRect();
      strike(box ? { x: box.right - 14, y: box.top + box.height / 2 - 14 } : { x: innerWidth / 2, y: innerHeight });
    }, reduced ? 0 : 280);
  };

  const swipe = () => {
    if (struck.current) return;
    if (reduced) return ignite();
    animate(x, travel * 0.72, { duration: 0.42, ease: [0.6, 0, 0.2, 1], onComplete: ignite });
  };

  return (
    <div className="striker relative z-20 border-t border-white/10">
      <div ref={track} className="wrap relative flex h-16 items-center !px-0">
        <motion.span
          className="absolute left-0 top-1/2 h-[3px] w-full origin-left -translate-y-1/2 rounded-full bg-gradient-to-r from-transparent via-[#FF7A2F]/60 to-[#FFB347]"
          style={{ transform: scorch }}
          aria-hidden="true"
        />
        <motion.p className="pointer-events-none absolute right-6 text-sm text-white/75" style={{ opacity: hintOpacity }}>
          Strike the match to enter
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
          className="relative z-10 ml-6 w-[130px] rounded-md py-4 md:w-[170px]"
        >
          <span className={lit ? "block" : "match-nudge block"}><FlatMatch lit={lit} className="block w-full" /></span>
        </motion.button>
      </div>
    </div>
  );
};

export default StrikeStrip;

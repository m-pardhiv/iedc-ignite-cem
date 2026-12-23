import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

/** Small inverted dot that opens into a ring over anything you can press. */
const CustomCursor = () => {
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { damping: 38, stiffness: 900, mass: 0.35 });
  const sy = useSpring(y, { damping: 38, stiffness: 900, mass: 0.35 });
  const [over, setOver] = useState(false);
  const [inGlass, setInGlass] = useState(false);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      const target = e.target as Element | null;
      // Over the header links the dot melts into the glass lens, which marks the spot instead.
      setInGlass(!!target?.closest?.("[data-glass-item]"));
      setOver(!!document.body.dataset.cursor || !!target?.closest?.("a, button, input, textarea, select, [role=button]"));
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [x, y]);

  return (
    <motion.div className="pointer-events-none fixed left-0 top-0 z-[99999] hidden mix-blend-difference md:block" style={{ x: sx, y: sy }} aria-hidden="true">
      <motion.div
        className="-ml-[17px] -mt-[17px] h-[34px] w-[34px] rounded-full border-white"
        initial={false}
        animate={inGlass ? { scale: 0, borderWidth: 0, backgroundColor: "rgba(255,255,255,1)" } : over ? { scale: 1, borderWidth: 1.5, backgroundColor: "rgba(255,255,255,0.12)" } : { scale: 0.3, borderWidth: 0, backgroundColor: "rgba(255,255,255,1)" }}
        transition={{ duration: 0.2 }}
      />
    </motion.div>
  );
};

export default CustomCursor;

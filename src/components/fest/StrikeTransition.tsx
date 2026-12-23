import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";

type Point = { x: number; y: number };
const StrikeContext = createContext<(from: Point) => void>(() => {});
export const useStrike = () => useContext(StrikeContext);

/**
 * The flame that floods the screen from a struck match and carries you into
 * /fest. It lives above the router pages so it survives the page change, and it
 * then clears like a flash of light to show the fest page underneath.
 */
export const StrikeProvider = ({ children }: { children: ReactNode }) => {
  const [origin, setOrigin] = useState<Point | null>(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const reduced = useReducedMotion();

  const strike = useCallback(
    (from: Point) => (reduced ? navigate("/fest") : setOrigin(from)),
    [navigate, reduced]
  );

  useEffect(() => {
    if (!origin || pathname !== "/fest") return;
    const t = window.setTimeout(() => setOrigin(null), 180);
    return () => window.clearTimeout(t);
  }, [origin, pathname]);

  const reach = origin
    ? Math.hypot(Math.max(origin.x, window.innerWidth - origin.x), Math.max(origin.y, window.innerHeight - origin.y)) + 40
    : 0;

  return (
    <StrikeContext.Provider value={strike}>
      {children}
      {createPortal(
        <AnimatePresence>
          {origin && (
            <motion.div key="flood" className="fixed inset-0 z-[9990]" exit={{ opacity: 0 }} transition={{ duration: 0.7 }} aria-hidden="true">
              {["#E5342B", "#FF7A2F", "#FFB347"].map((color, i) => (
                <motion.div
                  key={color}
                  className="absolute inset-0"
                  style={{ background: color }}
                  initial={{ clipPath: `circle(0px at ${origin.x}px ${origin.y}px)` }}
                  animate={{ clipPath: `circle(${reach}px at ${origin.x}px ${origin.y}px)` }}
                  transition={{ duration: 0.6, delay: i * 0.1, ease: [0.7, 0, 0.3, 1] }}
                  onAnimationComplete={i === 2 ? () => navigate("/fest") : undefined}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </StrikeContext.Provider>
  );
};

import { useEffect, useState, type RefObject } from "react";

/**
 * How near a 3D scene must be before it runs. On a phone, two scenes at once is what makes
 * scrolling stutter, so there one rests until a good part of it can be seen.
 */
export const sceneMargin = (wide: string) => (matchMedia("(max-width: 767px)").matches ? "-14% 0px" : wide);

/** True while the element is in (or near) view. 3D scenes stop drawing when it isn't. */
export function useOnScreen(ref: RefObject<HTMLElement>, margin = "0px") {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: margin });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [ref, margin]);
  return on;
}

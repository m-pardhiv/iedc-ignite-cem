import { useEffect, useState, type RefObject } from "react";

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

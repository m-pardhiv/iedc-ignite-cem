import { useEffect, useRef, type ReactNode } from "react";
import { useReducedMotion } from "framer-motion";

/**
 * An iron chain that hangs through everything inside it and glows red-hot down to where you have read.
 * Things marked data-link are joined to it: `onReach` says how many the heat has got to so far.
 */
const HotChain = ({ children, onReach }: { children: ReactNode; onReach: (count: number) => void }) => {
  const box = useRef<HTMLDivElement>(null), hot = useRef<HTMLDivElement>(null), tip = useRef<HTMLDivElement>(null);
  const reach = useRef(onReach);
  reach.current = onReach;
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = box.current!;
    let links: number[] = [], h = 0, y = 0, lit = -1, raf = 0;
    const measure = () => {
      const top = el.getBoundingClientRect().top;
      h = el.offsetHeight;
      links = [...el.querySelectorAll<HTMLElement>("[data-link]")].map((c) => { const r = c.getBoundingClientRect(); return r.top - top + r.height / 2; });
    };
    const heat = (to: number) => {
      // Moved, not resized, so the browser never has to lay it out or paint it again.
      hot.current!.style.transform = `translateY(${to - h}px)`;
      (hot.current!.firstElementChild as HTMLElement).style.transform = `translateY(${h - to}px)`;
      tip.current!.style.transform = `translate(-50%, ${to}px)`;
      const n = links.filter((l) => to >= l - 6).length;
      if (n !== lit) reach.current((lit = n));
    };
    measure();
    const ro = new ResizeObserver(() => { measure(); heat(reduced ? h : Math.min(y, h)); });
    ro.observe(el);
    if (reduced) { heat(h); return () => ro.disconnect(); }
    heat(0);
    const frame = () => {
      const target = Math.max(0, Math.min(h, innerHeight * 0.6 - el.getBoundingClientRect().top));
      if (Math.abs(target - y) > 0.3) heat((y += (target - y) * 0.16));
      raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) raf = requestAnimationFrame(frame); }, { rootMargin: "30%" });
    io.observe(el);
    return () => { ro.disconnect(); io.disconnect(); cancelAnimationFrame(raf); };
  }, [reduced]);

  return (
    <div ref={box} className="relative">
      <div className="pointer-events-none absolute inset-y-0 left-[18px] w-4 lg:left-1/2 lg:-translate-x-1/2" aria-hidden="true">
        <div className="links absolute inset-0" />
        <div className="absolute inset-y-0 -inset-x-3 overflow-hidden"><div ref={hot} className="absolute inset-0 overflow-hidden"><div className="links links-hot absolute inset-y-0 left-3" /></div></div>
        <div ref={tip} className="absolute left-1/2 top-0"><span className="absolute left-1/2 top-1/2 block h-[130px] w-[130px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: "radial-gradient(circle, rgb(255 226 168 / .95) 0, rgb(255 140 50 / .5) 16%, rgb(255 90 20 / .16) 42%, transparent 68%)" }} /></div>
      </div>
      {children}
    </div>
  );
};

export default HotChain;

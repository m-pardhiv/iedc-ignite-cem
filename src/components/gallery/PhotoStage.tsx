import { useEffect, useRef, useState, type KeyboardEvent, type MutableRefObject } from "react";
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform, type MotionValue } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Photo } from "@/lib/eventStyle";
import Lightbox from "./Lightbox";

const spring = { type: "spring", stiffness: 170, damping: 26, mass: 0.9 } as const;
const round = "grid h-10 w-10 place-items-center md:h-12 md:w-12 rounded-full bg-white/10 text-white transition-colors hover:bg-flame hover:text-ink";

/** Shortest signed distance round a ring of n. */
const wrap = (d: number, n: number) => ((((d + n / 2) % n) + n) % n) - n / 2;

const Card = ({ photo, i, n, pos, onPress }: { photo: Photo; i: number; n: number; pos: MotionValue<number>; onPress: () => void }) => {
  const off = useTransform(pos, (p) => wrap(i - p, n));
  const near = (o: number) => Math.min(1, Math.abs(o)), far = (o: number) => Math.max(0, Math.abs(o) - 1);
  const x = useTransform(off, (o) => `${Math.sign(o) * (near(o) * 78 + far(o) * 46)}%`);
  const rotateY = useTransform(off, (o) => -Math.sign(o) * near(o) * 34);
  const z = useTransform(off, (o) => -near(o) * 150 - far(o) * 130);
  const opacity = useTransform(off, (o) => Math.max(0, Math.min(1, 2.5 - Math.abs(o))));
  const zIndex = useTransform(off, (o) => 100 - Math.round(Math.abs(o) * 10));
  const visibility = useTransform(off, (o) => (Math.abs(o) > 2.5 ? "hidden" : "visible"));
  const shade = useTransform(off, (o) => near(o) * 0.42 + Math.min(1, far(o)) * 0.25);
  return (
    <motion.button
      type="button"
      tabIndex={-1}
      onClick={onPress}
      aria-label={`Open photo: ${photo.caption}`}
      style={{ x, rotateY, z, opacity, zIndex, visibility }}
      className="absolute inset-0 m-auto aspect-[3/4] h-full overflow-hidden rounded-[14px] bg-petrol shadow-[0_30px_50px_-24px_rgb(0_0_0/0.7)]"
    >
      <img src={photo.src} alt="" draggable={false} loading="lazy" decoding="async" className="h-full w-full object-cover" />
      <motion.span className="absolute inset-0 bg-ink" style={{ opacity: shade }} />
    </motion.button>
  );
};

/**
 * One photo in the light with its neighbours turned away in the wings.
 * Drag, swipe, use the arrows, or press a photo.
 */
const PhotoStage = ({ className = "h-[280px] sm:h-[460px]", ...rest }: Partial<Pick<Props, "className">> & Omit<Props, "className">) =>
  rest.photos.length ? <Stage className={className} {...rest} /> : null;

interface Props {
  photos: Photo[];
  className: string;
  /** Set here: goes to a photo picked at random. */
  shuffle?: MutableRefObject<(() => void) | null>;
}

const Stage = ({ photos, className, shuffle }: Props) => {
  // A ring needs at least six cards for the far side to stay out of sight.
  const ring = photos.length < 6 ? Array.from({ length: Math.ceil(6 / photos.length) }, () => photos).flat() : photos;
  const n = ring.length;
  const reduced = useReducedMotion();
  const pos = useMotionValue(reduced ? 0 : -2.5);
  const [current, setCurrent] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const held = useRef(0), moved = useRef(false), goal = useRef(0);

  useMotionValueEvent(pos, "change", (p) => setCurrent(((Math.round(p) % n) + n) % n));

  const go = (to: number) => {
    goal.current = to;
    if (reduced) pos.set(to);
    else animate(pos, to, spring);
  };
  useEffect(() => {
    if (!shuffle) return;
    // Never the one already on show, nor right beside it.
    shuffle.current = () => go(goal.current + (Math.random() < 0.5 ? -1 : 1) * (2 + Math.floor(Math.random() * Math.max(1, Math.floor(n / 2) - 2))));
    return () => { shuffle.current = null; };
  });
  // The first photos glide in when the stage scrolls into view.
  useEffect(() => {
    if (!box.current || reduced) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      animate(pos, goal.current, { ...spring, stiffness: 60, damping: 18 });
      io.disconnect();
    }, { threshold: 0.3 });
    io.observe(box.current);
    return () => io.disconnect();
  }, [pos, reduced]);

  const step = () => (box.current ? box.current.clientHeight * 0.75 * 0.78 : 260);
  const press = (i: number) => {
    if (moved.current) return;
    const d = Math.round(wrap(i - goal.current, n));
    if (d === 0) setOpen(i % photos.length);
    else go(goal.current + d);
  };
  const keys = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") go(goal.current + 1);
    if (e.key === "ArrowLeft") go(goal.current - 1);
  };

  return (
    <div role="group" aria-roledescription="carousel" aria-label="Photos" onKeyDown={keys}>
      <motion.div
        ref={box}
        className={`relative cursor-grab touch-pan-y select-none [perspective:1300px] active:cursor-grabbing ${className}`}
        onPointerDown={() => { moved.current = false; }}
        onPanStart={() => { pos.stop(); held.current = pos.get(); moved.current = true; }}
        onPan={(_, i) => pos.set(held.current - i.offset.x / step())}
        onPanEnd={(_, i) => go(Math.round(pos.get() - (i.velocity.x / step()) * 0.16))}
      >
        {ring.map((p, i) => <Card key={i} photo={p} i={i} n={n} pos={pos} onPress={() => press(i)} />)}
      </motion.div>
      {/* The pool of light the photo stands in. */}
      <div className="mx-auto -mt-3 h-7 w-[min(70%,460px)] rounded-[50%] bg-[radial-gradient(closest-side,rgb(255_179_71/0.42),transparent)]" aria-hidden="true" />
      <div className="mt-5 flex items-center justify-center gap-5">
        <button className={round} onClick={() => go(goal.current - 1)} aria-label="Previous photo"><ArrowLeft size={19} /></button>
        <p className="display w-[min(52vw,300px)] text-center text-base leading-snug" aria-live="polite">{ring[current % n].group}</p>
        <button className={round} onClick={() => go(goal.current + 1)} aria-label="Next photo"><ArrowRight size={19} /></button>
      </div>
      <Lightbox photos={photos} index={open} onChange={setOpen} />
    </div>
  );
};

export default PhotoStage;

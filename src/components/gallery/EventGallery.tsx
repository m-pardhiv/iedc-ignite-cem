import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import type { Photo } from "@/lib/eventStyle";
import Lightbox from "./Lightbox";

const round = "grid h-12 w-12 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-flame hover:text-ink disabled:opacity-30";
const ease = [0.16, 1, 0.3, 1] as const;

/** Tile sizes that always fill the block, for one to five photos. */
const LAYOUT: Record<number, string[]> = {
  1: ["col-span-2 row-span-3 md:col-span-4 md:row-span-2"],
  2: ["col-span-2 row-span-2", "col-span-2 row-span-1 md:row-span-2"],
  3: ["col-span-2 row-span-2", "md:col-span-2", "md:col-span-2"],
  4: ["col-span-2 row-span-2", "", "", "col-span-2"],
  5: ["col-span-2 row-span-2", "", "", "", ""],
};

/** An event's own photos, one spread at a time. Turning the page wipes each tile over to its next photo. */
const EventGallery = ({ photos }: { photos: Photo[] }) => {
  const mobile = useIsMobile();
  const size = Math.min(photos.length, mobile ? 3 : 5);
  const pages = Math.ceil(photos.length / size);
  const [turn, setTurn] = useState({ page: 0, by: 1 });
  const [open, setOpen] = useState<number | null>(null);
  const page = turn.page % pages;
  const at = (p: number) => Array.from({ length: size }, (_, k) => (p * size + k) % photos.length);
  const go = (by: number) => setTurn((t) => ({ page: ((t.page % pages) + by + pages) % pages, by }));

  // Have the next spread ready before it is asked for.
  const next = at((page + 1) % pages).map((i) => photos[i].src).join("|");
  useEffect(() => {
    const t = window.setTimeout(() => next.split("|").forEach((src) => { new Image().src = src; }), 600);
    return () => window.clearTimeout(t);
  }, [next]);

  return (
    <>
      <motion.ul
        className="grid aspect-[2/3] touch-pan-y grid-cols-2 grid-rows-3 gap-2.5 sm:aspect-[4/5] md:aspect-[2/1] md:grid-cols-4 md:grid-rows-2 md:gap-3"
        onPanEnd={(_, i) => pages > 1 && Math.abs(i.offset.x) > 60 && Math.abs(i.offset.x) > Math.abs(i.offset.y) && go(i.offset.x < 0 ? 1 : -1)}
      >
        {at(page).map((index, k) => {
          const p = photos[index];
          return (
            <li key={k} className={LAYOUT[size][k]}>
              <button
                onClick={() => setOpen(index)}
                aria-label={`Open photo: ${p.caption}`}
                className="group relative block h-full w-full overflow-hidden rounded-[12px] bg-petrol focus-visible:outline-offset-[-6px]"
              >
                <AnimatePresence initial={false}>
                  {/* A wipe made of two opposite slides: the frame moves in while its photo stays put. */}
                  <motion.span
                    key={p.id}
                    className="absolute inset-0 block overflow-hidden"
                    initial={{ x: turn.by > 0 ? "100%" : "-100%", zIndex: 1 }}
                    animate={{ x: "0%", zIndex: 1 }}
                    exit={{ opacity: 0.99, zIndex: 0 }}
                    transition={{ duration: 0.75, delay: k * 0.06, ease }}
                  >
                    <motion.span
                      className="absolute inset-0 block"
                      initial={{ x: turn.by > 0 ? "-100%" : "100%" }}
                      animate={{ x: "0%" }}
                      transition={{ duration: 0.75, delay: k * 0.06, ease }}
                    >
                      <img src={p.src} alt="" draggable={false} decoding="async" className="h-full w-full object-cover object-[50%_62%] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]" />
                    </motion.span>
                  </motion.span>
                </AnimatePresence>
              </button>
            </li>
          );
        })}
      </motion.ul>
      {pages > 1 && (
        <div className="mt-6 flex items-center gap-4">
          <button className={round} onClick={() => go(-1)} aria-label="Previous photos"><ArrowLeft size={19} /></button>
          <button className={round} onClick={() => go(1)} aria-label="More photos"><ArrowRight size={19} /></button>
          <div className="ml-2 h-[3px] flex-1 overflow-hidden rounded-full bg-white/15" aria-hidden="true">
            <motion.div className="h-full origin-left rounded-full bg-flame" initial={false} animate={{ scaleX: (page + 1) / pages }} transition={{ duration: 0.7, ease }} />
          </div>
        </div>
      )}
      <Lightbox photos={photos} index={open} onChange={setOpen} />
    </>
  );
};

export default EventGallery;

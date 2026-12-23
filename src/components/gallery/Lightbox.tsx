import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import type { Photo } from "@/lib/eventStyle";
import { useScrollLock } from "@/lib/scroll";

const round = "grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-flame hover:text-ink";

interface Props {
  photos: Photo[];
  index: number | null;
  onChange: (index: number | null) => void;
}

/** Full-screen viewer: arrow keys, buttons or swipe. */
const Lightbox = ({ photos, index, onChange }: Props) => {
  const open = index !== null && !!photos[index];
  const photo = open ? photos[index] : undefined;
  const [direction, setDirection] = useState(1);
  useScrollLock(open);

  const step = (by: number) => {
    if (index === null) return;
    setDirection(by);
    onChange((index + by + photos.length) % photos.length);
  };

  // Have both neighbours ready to show.
  useEffect(() => {
    if (index === null) return;
    [1, -1].forEach((d) => {
      new Image().src = photos[(index + d + photos.length) % photos.length].src;
    });
  }, [index, photos]);

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onChange(null)}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay-fade fixed inset-0 z-[9000] bg-ink" />
        <Dialog.Content
          data-lenis-prevent
          aria-describedby={undefined}
          className="overlay-fade fixed inset-0 z-[9001] flex flex-col focus:outline-none"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") step(1);
            if (e.key === "ArrowLeft") step(-1);
          }}
        >
          <div className="flex items-center justify-between gap-4 p-4 text-white md:px-8">
            <div className="min-w-0">
              <Dialog.Title className="display truncate text-base md:text-lg">{photo?.caption ?? "Photo"}</Dialog.Title>
              {photo && photo.group !== photo.caption && <p className="truncate text-sm text-white/75">{photo.group}</p>}
            </div>
            <Dialog.Close className={round} aria-label="Close photo viewer"><X size={20} strokeWidth={2} /></Dialog.Close>
          </div>

          <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-4 md:gap-8 md:px-8">
            <button className={`${round} z-10 hidden md:grid`} onClick={() => step(-1)} aria-label="Previous photo"><ArrowLeft strokeWidth={2} /></button>
            <div className="relative h-full min-w-0 flex-1">
              <AnimatePresence initial={false} custom={direction}>
                {photo && (
                  <motion.img
                    key={photo.id}
                    src={photo.src}
                    alt={photo.caption}
                    draggable={false}
                    custom={direction}
                    variants={{
                      enter: (d: number) => ({ x: d * 160, opacity: 0 }),
                      rest: { x: 0, opacity: 1 },
                      leave: (d: number) => ({ x: d * -160, opacity: 0 }),
                    }}
                    initial="enter"
                    animate="rest"
                    exit="leave"
                    transition={{ type: "spring", stiffness: 260, damping: 28 }}
                    drag="x"
                    dragSnapToOrigin
                    dragElastic={0.6}
                    onDragEnd={(_, i) => Math.abs(i.offset.x) > 80 && step(i.offset.x < 0 ? 1 : -1)}
                    className="absolute inset-0 m-auto max-h-full max-w-full touch-pan-y rounded-lg object-contain"
                  />
                )}
              </AnimatePresence>
            </div>
            <button className={`${round} z-10 hidden md:grid`} onClick={() => step(1)} aria-label="Next photo"><ArrowRight strokeWidth={2} /></button>
          </div>

          <div className="flex items-center justify-center gap-3 p-4 md:px-8 md:pb-7">
            <button className={`${round} md:hidden`} onClick={() => step(-1)} aria-label="Previous photo"><ArrowLeft strokeWidth={2} /></button>
            <div className="h-[3px] w-[min(46vw,260px)] overflow-hidden rounded-full bg-white/15" aria-hidden="true">
              <motion.div className="h-full origin-left rounded-full bg-flame" initial={false} animate={{ scaleX: ((index ?? 0) + 1) / photos.length }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} />
            </div>
            <button className={`${round} md:hidden`} onClick={() => step(1)} aria-label="Next photo"><ArrowRight strokeWidth={2} /></button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export default Lightbox;

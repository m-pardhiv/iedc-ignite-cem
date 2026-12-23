import { useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { animate, motion, useMotionValue } from "framer-motion";
import { RotateCcw } from "lucide-react";

/** Scrap: name, start position in % of the board, start angle, drawing. */
const scrap: { name: string; x: number; y: number; turn: number; w: number; h: number; art: ReactNode }[] = [
  { name: "Cardboard sheet", x: 5, y: 8, turn: -8, w: 128, h: 58, art: <><rect width="128" height="58" rx="3" fill="#C99A5B" /><path d="M0 19h128M0 39h128" stroke="#A97B42" strokeWidth="2" /></> },
  { name: "Cardboard roof", x: 38, y: 6, turn: 0, w: 124, h: 54, art: <><path d="M62 0 124 54H0Z" fill="#FF7A2F" /><path d="M62 0 82 54H42Z" fill="#E5672A" /></> },
  { name: "Wooden stick", x: 74, y: 8, turn: 14, w: 13, h: 104, art: <rect width="13" height="104" rx="4" fill="#D9C08C" /> },
  { name: "Wooden stick", x: 84, y: 8, turn: -6, w: 13, h: 104, art: <rect width="13" height="104" rx="4" fill="#D9C08C" /> },
  { name: "Bottle cap", x: 8, y: 48, turn: 0, w: 46, h: 46, art: <><circle cx="23" cy="23" r="23" fill="#F7F9F8" /><circle cx="23" cy="23" r="15" fill="#5F98A6" /></> },
  { name: "Bottle cap", x: 23, y: 55, turn: 0, w: 46, h: 46, art: <><circle cx="23" cy="23" r="23" fill="#F7F9F8" /><circle cx="23" cy="23" r="15" fill="#5F98A6" /></> },
  { name: "Tin can", x: 47, y: 42, turn: 0, w: 48, h: 64, art: <><rect width="48" height="64" rx="6" fill="#9FB9BF" /><rect y="17" width="48" height="29" fill="#E5342B" /></> },
  { name: "Leafy twig", x: 64, y: 58, turn: 0, w: 50, h: 58, art: <><path d="M25 58V22" stroke="#7A5A2E" strokeWidth="5" /><path d="M25 34C4 34 2 16 4 8c16 0 22 12 21 26ZM25 26C25 8 36 0 48 2c1 16-9 25-23 24Z" fill="#5BAF7A" /></> },
];

const Piece = ({ piece, board, onTouch, index }: { piece: (typeof scrap)[number]; board: RefObject<HTMLDivElement>; onTouch: (el: HTMLElement) => void; index: number }) => {
  const x = useMotionValue(0), y = useMotionValue(0), rotate = useMotionValue(piece.turn);
  const quarter = () => animate(rotate, Math.round((rotate.get() + 45) / 45) * 45, { type: "spring", stiffness: 300, damping: 22 });
  const keys = (e: KeyboardEvent) => {
    const step = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key];
    if (step) {
      e.preventDefault();
      x.set(x.get() + step[0]);
      y.set(y.get() + step[1]);
    }
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); quarter(); }
  };
  return (
    <motion.div
      role="button"
      tabIndex={0}
      aria-label={`${piece.name}. Arrow keys move it, Enter turns it.`}
      drag
      dragConstraints={board}
      dragElastic={0.08}
      dragMomentum={false}
      whileDrag={{ scale: 1.08 }}
      onPointerDown={(e) => onTouch(e.currentTarget as HTMLElement)}
      onTap={quarter}
      onKeyDown={keys}
      initial={{ scale: 0, opacity: 0 }}
      whileInView={{ scale: 1, opacity: 1 }}
      viewport={{ once: true }}
      transition={{ type: "spring", stiffness: 260, damping: 18, delay: index * 0.05 }}
      className="absolute cursor-grab touch-none rounded active:cursor-grabbing"
      style={{ left: `${piece.x}%`, top: `${piece.y}%`, x, y, rotate, width: piece.w * 0.88 }}
    >
      <svg viewBox={`0 0 ${piece.w} ${piece.h}`} className="block w-full overflow-visible drop-shadow-[0_6px_6px_rgb(0_0_0/0.3)]" aria-hidden="true">{piece.art}</svg>
    </motion.div>
  );
};

/** A tray of scrap to build with, as the real teams will. */
const IdeaToy = () => {
  const board = useRef<HTMLDivElement>(null);
  const top = useRef(10);
  const [round, setRound] = useState(0);
  return (
    <>
      <div ref={board} className="relative h-[290px] overflow-hidden rounded-[10px] bg-ink/60">
        <div className="absolute inset-x-0 bottom-0 h-9 bg-[#2C7A58]/70" aria-hidden="true" />
        {scrap.map((p, i) => <Piece key={`${round}-${i}`} index={i} piece={p} board={board} onTouch={(el) => { el.style.zIndex = String(++top.current); }} />)}
      </div>
      <div className="mt-4 flex items-center justify-between gap-4">
        <p className="text-[0.9375rem] text-white/80">Drag the scrap to build something. Tap a piece to turn it.</p>
        <button onClick={() => setRound((n) => n + 1)} aria-label="Start over" title="Start over" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10 transition-colors hover:bg-flame hover:text-ink"><RotateCcw size={17} /></button>
      </div>
    </>
  );
};

export default IdeaToy;

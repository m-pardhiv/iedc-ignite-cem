import { useEffect, useRef, type MutableRefObject, type PointerEvent, type RefObject } from "react";
import { Heart, Play, RotateCcw } from "lucide-react";

export type Round = "ready" | "playing" | "over";

/** The words, button and playing field of "Catch the ideas". What falls, and Igno, are drawn over it by GalleryScene. */
const CatchGame = ({ field, aim, round, score, best, lives, ready, onStart }: {
  field: RefObject<HTMLDivElement>;
  aim: MutableRefObject<{ x: number | null; dir: number }>;
  round: Round; score: number; best: number; lives: number;
  /** The scene is drawn, so it can begin. */
  ready: boolean;
  onStart: () => void;
}) => {
  const held = useRef(false);
  const playing = round === "playing";
  const follow = (clientX: number) => {
    const box = field.current?.getBoundingClientRect();
    if (box) aim.current = { x: clientX - box.left, dir: 0 };
  };

  // While playing, a mouse steers from anywhere and the arrow keys work without picking the field first.
  useEffect(() => {
    if (!playing) return;
    const mouse = (e: globalThis.PointerEvent) => { if (e.pointerType !== "touch") follow(e.clientX); };
    const key = (e: KeyboardEvent) => {
      const dir = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
      if (!dir) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.type === "keydown") aim.current = { x: null, dir };
      else if (aim.current.dir === dir) aim.current = { x: null, dir: 0 };
    };
    window.addEventListener("pointermove", mouse, { passive: true });
    window.addEventListener("keydown", key, true);
    window.addEventListener("keyup", key, true);
    return () => {
      window.removeEventListener("pointermove", mouse);
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("keyup", key, true);
      aim.current = { x: null, dir: 0 };
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  const touch = {
    onPointerDown: (e: PointerEvent) => { held.current = true; if (playing) follow(e.clientX); },
    onPointerMove: (e: PointerEvent) => { if (playing && held.current && e.pointerType === "touch") follow(e.clientX); },
    onPointerUp: () => { held.current = false; },
    onPointerCancel: () => { held.current = false; },
  };

  return (
    <div className="mx-auto flex w-full max-w-[340px] flex-col xl:max-w-none">
      <h3 className="text-lg leading-tight lg:text-xl">Catch the ideas</h3>
      <p className="mt-1.5 text-[0.9375rem] leading-snug text-white/80">Move Igno under the glowing bulbs. You have 3 lives, and each rock that hits takes one.</p>
      <div className="mt-4 flex min-h-[44px] items-center justify-between gap-3">
        {playing ? (
          <p className="display text-xl" aria-hidden="true">{score}<span className="ml-1.5 font-sans text-sm font-semibold text-white/75">caught</span></p>
        ) : (
          <button className="btn btn-flame !min-h-[44px] !px-4 !text-sm" onClick={onStart} disabled={!ready}>
            {round === "over" ? <><RotateCcw size={15} aria-hidden="true" /> Play again</> : <><Play size={15} fill="currentColor" aria-hidden="true" /> Play</>}
          </button>
        )}
        <p role="status" className="text-right text-[0.9375rem] font-semibold">
          {playing ? <><span className="sr-only">{lives} {lives === 1 ? "life" : "lives"} left</span><span className="flex gap-1.5" aria-hidden="true">{[1, 2, 3].map((n) => <Heart key={n} size={20} className={`transition-all duration-300 ${n <= lives ? "fill-flame text-flame" : "scale-90 text-white/35"}`} />)}</span></> : round === "over" ? `You caught ${score}${score && score === best ? ". Your best!" : ""}` : best ? `Your best: ${best}` : ""}
        </p>
      </div>
      <div ref={field} {...touch} className="relative mt-3 h-[310px] touch-pan-y select-none xl:h-[372px]" />
    </div>
  );
};

export default CatchGame;

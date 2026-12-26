import type { ReactNode, RefObject } from "react";
import { RotateCcw } from "lucide-react";
import type { Board, Letter, Player } from "./sos";

export type Turn = "you" | "igno" | "over";

/** The board's words and buttons. The stone, the letters and Igno are drawn over it by IntroScene. */
const SosGame = ({ board, marks, turn, winner, letter, drawn, poke, onLetter, onPlay, onAgain, children }: {
  board: RefObject<HTMLDivElement>; marks: Board; turn: Turn; winner: Player | null; letter: Letter;
  /** The 3D scene is there to draw it. */
  drawn: boolean; poke: () => void;
  onLetter: (l: Letter) => void; onPlay: (at: number) => void; onAgain: () => void; children?: ReactNode;
}) => {
  const news = turn === "you" ? "Your turn" : turn === "igno" ? "Igno's turn" : winner === "you" ? "You beat Igno!" : winner === "igno" ? "Igno wins this one" : "It's a draw";
  return (
    <div className="mx-auto flex w-full max-w-[340px] flex-col">
      <h3 className="text-lg leading-tight lg:text-xl">Play SOS with Igno</h3>
      <p className="mt-1.5 text-[0.9375rem] leading-snug text-white/80">Pick a letter, then a square. First to spell SOS in a line wins.</p>
      <div className="mt-4 flex min-h-[44px] items-center justify-between gap-3">
        {turn === "over" ? (
          <button className="btn btn-flame !px-4 !text-sm" onClick={onAgain}><RotateCcw size={15} aria-hidden="true" /> Play again</button>
        ) : (
          <div role="group" aria-label="Your letter" className="flex gap-1.5">
            {(["S", "O"] as const).map((l) => (
              <button key={l} aria-pressed={letter === l} onClick={() => onLetter(l)} className={`display h-11 w-11 rounded-full text-lg transition-colors ${letter === l ? "bg-flame text-ink" : "bg-white/[0.1] hover:bg-white/[0.18]"}`}>{l}</button>
            ))}
          </div>
        )}
        <p role="status" className="text-right text-[0.9375rem] font-semibold">{news}</p>
      </div>

      <div className="relative mt-6 h-[calc(var(--board)+84px)] [--board:168px] xl:[--board:180px]">
        {!drawn && children}
        <div ref={board} className={`absolute right-2 top-0 grid h-[var(--board)] w-[var(--board)] grid-cols-3 gap-1.5 ${drawn ? "" : "rounded-xl bg-petrol2 p-1.5"}`}>
          {marks.map((m, i) => (
            <button
              key={i}
              disabled={!!m || turn !== "you"}
              onClick={() => onPlay(i)}
              aria-label={`Row ${Math.floor(i / 3) + 1}, column ${(i % 3) + 1}: ${m ? `${m.letter}, ${m.by === "you" ? "yours" : "Igno's"}` : "empty"}`}
              className={`relative z-20 rounded-[9px] transition-colors enabled:hover:bg-white/[0.14] ${drawn ? "" : "bg-ink"}`}
            >
              {m && !drawn && <span className={`display text-2xl ${m.by === "you" ? "text-white" : "text-flame"}`}>{m.letter}</span>}
            </button>
          ))}
        </div>
        {drawn && <button onClick={poke} aria-label="Poke Igno" className="absolute left-0 top-2 z-20 h-[calc(var(--board)-8px)] w-[104px] rounded-2xl" />}
      </div>
    </div>
  );
};

export default SosGame;

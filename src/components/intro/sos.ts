/** SOS on nine squares. Players take turns to write an S or an O, and whoever completes S-O-S in a line wins. */
export type Letter = "S" | "O";
export type Player = "you" | "igno";
export interface Mark { letter: Letter; by: Player }
export type Board = (Mark | null)[];

export const emptyBoard = (): Board => Array(9).fill(null);

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

/** The three squares that spell S-O-S, if any do. */
export const findSos = (b: Board) => LINES.find((line) => line.map((i) => b[i]?.letter ?? " ").join("") === "SOS") ?? null;

export const isFull = (b: Board) => b.every(Boolean);

export const put = (b: Board, at: number, mark: Mark): Board => b.map((m, i) => (i === at ? mark : m));

interface Move { at: number; letter: Letter }
const moves = (b: Board): Move[] => b.flatMap((m, at) => (m ? [] : (["S", "O"] as const).map((letter) => ({ at, letter }))));
const wins = (b: Board, { at, letter }: Move, by: Player) => !!findSos(put(b, at, { letter, by }));
const any = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/** Igno finishes an S-O-S when he sees one. Otherwise he plays safe, but takes enough risks that most games get a winner. */
export function ignoMove(b: Board, risk = 0.3): Move {
  const all = moves(b), winning = all.filter((m) => wins(b, m, "igno"));
  if (winning.length) return any(winning);
  const givesAway = (m: Move) => {
    const next = put(b, m.at, { letter: m.letter, by: "igno" });
    return moves(next).some((reply) => wins(next, reply, "you"));
  };
  const risky = all.filter(givesAway), safe = all.filter((m) => !givesAway(m));
  const pick = Math.random() < risk ? risky : safe;
  return any(pick.length ? pick : all);
}

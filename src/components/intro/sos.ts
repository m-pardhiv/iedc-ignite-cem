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

/** How the game ends for whoever moves next if both play perfectly: 1 a win, 0 a draw, -1 a loss. */
const outlooks = new Map<string, number>();
function outlook(b: Board): number {
  const key = b.map((m) => m?.letter ?? ".").join("");
  let best = outlooks.get(key);
  if (best === undefined) {
    best = isFull(b) ? 0 : -1;
    for (const m of moves(b)) {
      best = Math.max(best, worth(b, m, "igno"));
      if (best === 1) break;
    }
    outlooks.set(key, best);
  }
  return best;
}
/** The same, for the player making this move. Who wrote a letter never matters, only what it says. */
const worth = (b: Board, m: Move, by: Player) => (wins(b, m, by) ? 1 : -outlook(put(b, m.at, { letter: m.letter, by })));

/** Igno reads the game to its end and picks the move that leaves the most ways to go wrong. Now and then he slips, so he can be beaten. */
export function ignoMove(b: Board, slip = 0.08): Move {
  const all = moves(b), winning = all.filter((m) => wins(b, m, "igno"));
  if (winning.length) return any(winning);
  const rated = all.map((m) => ({ m, worth: worth(b, m, "igno") }));
  const best = Math.max(...rated.map((r) => r.worth));
  const worse = rated.filter((r) => r.worth < best);
  if (worse.length && Math.random() < slip) return any(worse).m;
  const traps = rated.filter((r) => r.worth === best).map(({ m }) => {
    const next = put(b, m.at, { letter: m.letter, by: "igno" }), replies = moves(next);
    return { m, odds: replies.filter((r) => worth(next, r, "you") < 0).length / (replies.length || 1) };
  });
  const most = Math.max(...traps.map((t) => t.odds));
  return any(traps.filter((t) => t.odds === most)).m;
}

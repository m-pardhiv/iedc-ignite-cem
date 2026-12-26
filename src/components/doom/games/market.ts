/** The rules of Igno's stall, apart from the drawing. */
export interface Day { news: string; people: number; /** What they would pay, on average. */ pays: number }
export const COST = 10, PURSE = 100, MOST = 20, DEAREST = 80;

const first: Day = { news: "An ordinary day. About ten people pass by.", people: 10, pays: 30 };
const between: Day[] = [
  { news: "The lava is rising and so is the heat. Everyone is thirsty.", people: 14, pays: 44 },
  { news: "It's raining ash. Hardly anyone goes out.", people: 5, pays: 32 },
  { news: "A rival opens next door and sells at 20.", people: 12, pays: 21 },
  { news: "Igno is in the news. There's a queue round the crater.", people: 19, pays: 32 },
];
const last: Day = { news: "The last day before the end. Nobody is saving any more.", people: 15, pays: 56 };

const shuffle = <T,>(list: T[]) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** Five days, each with its customers and the most that each of them would pay. */
export const week = () => [first, ...shuffle(between).slice(0, 3), last].map((day) => ({
  ...day, crowd: shuffle(Array.from({ length: day.people }, (_, i) => day.pays * (0.65 + (0.7 * (i + 0.5)) / day.people) + Math.random() * 3)),
}));
export type Week = ReturnType<typeof week>;

/** What happens to each customer in turn. */
export const sell = (crowd: number[], made: number, price: number) => {
  let left = made;
  const each = crowd.map((most) => (most < price ? "dear" : left > 0 ? (left--, "buys") : "late") as "dear" | "buys" | "late");
  const count = (w: string) => each.filter((e) => e === w).length;
  return { each, sold: count("buys"), dear: count("dear"), late: count("late"), left };
};

/** The most coins anyone could have ended this week with. */
export const ceiling = (days: Week) => days.reduce((purse, { crowd }) => {
  let best = purse;
  for (let price = 5; price <= DEAREST; price += 5) {
    const made = Math.min(MOST, Math.floor(purse / COST), crowd.filter((m) => m >= price).length);
    best = Math.max(best, purse - made * COST + made * price);
  }
  return best;
}, PURSE);

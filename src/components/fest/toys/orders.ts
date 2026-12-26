/*
 * The small world of the scrap game: a board 360 wide, pieces that stay where they are put, and
 * drops or a ball that fall on them. No drawing here, so that every order can be tried out in a test.
 */
export const WIDE = 360, GROUND = 236, TALL = 326;

type P = [x: number, y: number];
export interface Scrap { name: string; cost: number; w: number; h: number; /** Its outline round its own middle, clockwise. */ shape: P[] }
const box = (w: number, h: number): P[] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
const plank = { w: 112, h: 13 }, card = { w: 76, h: 9 }, stick = { w: 62, h: 8 }, can = { w: 32, h: 44 }, roof = { w: 92, h: 36 };
export const scrap: Scrap[] = [
  { name: "Plank", cost: 30, ...plank, shape: box(plank.w, plank.h) },
  { name: "Cardboard", cost: 15, ...card, shape: box(card.w, card.h) },
  { name: "Cardboard", cost: 15, ...card, shape: box(card.w, card.h) },
  { name: "Stick", cost: 10, ...stick, shape: box(stick.w, stick.h) },
  { name: "Stick", cost: 10, ...stick, shape: box(stick.w, stick.h) },
  { name: "Tin can", cost: 20, ...can, shape: box(can.w, can.h) },
  { name: "Paper roof", cost: 25, ...roof, shape: [[0, -roof.h / 2], [roof.w / 2, roof.h / 2], [-roof.w / 2, roof.h / 2]] },
];

export interface Order {
  ask: string; budget: number;
  /** What falls: from a stretch of the board, over some seconds. */
  from: { x: [number, number]; y: number; vx: [number, number]; vy: number; count: number; over: number; r: number; bounce: number };
  /** The place that matters, and whether things should land in it. */
  spot: { x: number; y: number; w: number; h: number }; want: "in" | "out"; share: number;
  /** Walls that belong to the order itself. */
  fixed: P[][]; scene: "rain" | "ball" | "pipe"; good: string; bad: string;
}
const at = (x: number, y: number, w: number, h: number): P[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export const orders: Order[] = [
  {
    ask: "Keep the seedlings dry.", budget: 60, scene: "rain", want: "out", share: 0.03,
    from: { x: [-90, 420], y: -10, vx: [-70, 90], vy: 260, count: 190, over: 2.6, r: 2.4, bounce: 0.2 },
    spot: { x: 134, y: GROUND - 34, w: 88, h: 34 }, fixed: [],
    good: "Dry as a bone.", bad: "They got soaked. The wind blows both ways.",
  },
  {
    ask: "Water the crop from the pipe.", budget: 70, scene: "pipe", want: "in", share: 0.5,
    from: { x: [74, 80], y: 34, vx: [0, 0], vy: 40, count: 70, over: 2.2, r: 2.6, bounce: 0.12 },
    spot: { x: 250, y: GROUND - 34, w: 66, h: 34 },
    fixed: [[[160, GROUND], [172, GROUND - 52], [190, GROUND - 74], [208, GROUND - 60], [222, GROUND]]],
    good: "The whole row is drinking.", bad: "Most of it missed the crop.",
  },
  {
    ask: "Get the ball into the crate.", budget: 80, scene: "ball", want: "in", share: 1,
    from: { x: [40, 40], y: 22, vx: [0, 0], vy: 0, count: 1, over: 0, r: 9, bounce: 0.42 },
    spot: { x: 277, y: GROUND - 28, w: 58, h: 28 },
    fixed: [at(270, GROUND - 34, 7, 34), at(335, GROUND - 52, 7, 52)],
    good: "Straight in.", bad: "So close. Try another slope.",
  },
];

/** A piece as it stands on the board. `turn` is in degrees. */
export interface Placed { shape: P[]; x: number; y: number; turn: number }
export const outline = ({ shape, x, y, turn }: Placed): P[] => {
  const c = Math.cos((turn * Math.PI) / 180), s = Math.sin((turn * Math.PI) / 180);
  return shape.map(([a, b]) => [x + a * c - b * s, y + a * s + b * c]);
};

export interface Drop { x: number; y: number; vx: number; vy: number; hit: boolean; gone: boolean; age: number }
const STEP = 1 / 180, PULL = 560;

export function trial(order: Order, pieces: Placed[], random: () => number = Math.random) {
  const walls = [...order.fixed, ...pieces.map(outline)], { from, spot } = order, drops: Drop[] = [];
  let time = 0, owed = 0, sent = 0, hits = 0, calm = 0;
  const push = (d: Drop, r: number) => {
    for (const w of walls) {
      // The nearest point of the outline, and whether the middle of the drop is inside it.
      let near = 1e9, nx = 0, ny = 0, inside = true;
      for (let i = 0; i < w.length; i++) {
        const [ax, ay] = w[i], [bx, by] = w[(i + 1) % w.length], ex = bx - ax, ey = by - ay, px = d.x - ax, py = d.y - ay;
        if (ex * py - ey * px < 0) inside = false;
        const u = Math.max(0, Math.min(1, (px * ex + py * ey) / (ex * ex + ey * ey))), dx = px - ex * u, dy = py - ey * u, far = Math.sqrt(dx * dx + dy * dy);
        if (far < near) { near = far; nx = dx; ny = dy; }
      }
      if (!inside && near >= r) continue;
      const k = (inside ? -1 : 1) / (near || 1);
      nx *= k; ny *= k;
      const out = inside ? near + r : r - near, v = d.vx * nx + d.vy * ny;
      d.x += nx * out; d.y += ny * out;
      if (v < 0) { const b = v < -40 ? 1 + from.bounce : 1; d.vx -= nx * v * b; d.vy -= ny * v * b; }
    }
  };
  const step = () => {
    time += STEP;
    for (owed += from.over ? (from.count / from.over) * STEP : 1; owed >= 1 && sent < from.count; owed--, sent++) drops.push({ x: from.x[0] + (from.x[1] - from.x[0]) * random(), y: from.y, vx: from.vx[0] + (from.vx[1] - from.vx[0]) * random(), vy: from.vy, hit: false, gone: false, age: 0 });
    let moving = false;
    for (const d of drops) {
      if (d.gone) continue;
      d.age += STEP;
      d.vy += PULL * STEP;
      d.x += d.vx * STEP;
      d.y += d.vy * STEP;
      push(d, from.r);
      if (!d.hit && d.x > spot.x && d.x < spot.x + spot.w && d.y > spot.y && d.y < spot.y + spot.h) { d.hit = true; hits++; }
      if (d.y > GROUND - from.r) {
        d.y = GROUND - from.r;
        if (order.scene === "ball") { d.vy = d.vy > 40 ? -d.vy * from.bounce : 0; d.vx *= 1 - 1.4 * STEP; } else d.gone = true;
      }
      if (order.scene !== "ball" && (d.hit || d.age > 5)) d.gone = true;
      if (d.x > WIDE + 20 || d.x < -110) d.gone = true;
      if (!d.gone && d.vx * d.vx + d.vy * d.vy > 30) moving = true;
    }
    calm = moving || sent < from.count ? 0 : calm + STEP;
  };
  const share = () => hits / from.count;
  return {
    drops,
    run(dt: number) { for (let n = Math.round(dt / STEP); n > 0; n--) step(); },
    get done() { return calm > 0.25 || time > 7 || (order.want === "in" && order.scene === "ball" && hits > 0 && time > 0.2); },
    get won() { return order.want === "in" ? share() >= order.share : share() <= order.share; },
    get hits() { return hits; },
  };
}

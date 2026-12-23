import * as THREE from "three";
import { SKIN, SKULL } from "../../src/components/three/ignoJoints";
import { blend, cut, ellipsoid, hypot, limb, sculpt, smooth } from "./sculpt";

/**
 * Igno's head: one full flame, made of three nested ones. Red wraps round the
 * back and sides, yellow rises inside it, and a golden one, the same gold as his
 * body, holds the face. Every tip points up. Origin at the neck, facing +z.
 */
const { max, min, abs, PI } = Math;
const vec = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const rgb = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace); // keep sRGB numbers as they are

/* ── Golden head ───────────────────────────────────────────── */

interface Tongue { path: [THREE.Vector3, THREE.Vector3, THREE.Vector3]; r: number }
/** Distance to one tongue: a ball that shrinks as it slides along a curve. */
const lick = (x: number, y: number, z: number, { path: [a, b, c], r }: Tongue) => {
  const at = (t: number) => {
    const p = (1 - t) * (1 - t), q = 2 * t * (1 - t), s = t * t;
    return hypot(x - a.x * p - b.x * q - c.x * s, y - a.y * p - b.y * q - c.y * s, z - a.z * p - b.z * q - c.z * s)
      - (0.03 + r * (1 - t) ** 0.85 * (1 - 0.18 * Math.sin(PI * t)) * (0.45 + 0.55 * smooth(t, 0, 0.3)));
  };
  let best = 0, d = 1e9;
  for (let i = 0; i <= 14; i++) { const e = at(i / 14); if (e < d) { d = e; best = i / 14; } }
  if (d > 0.35) return d;
  let lo = max(0, best - 1 / 14), hi = min(1, best + 1 / 14);
  for (let i = 0; i < 18; i++) {
    const m = lo + (hi - lo) * 0.382, n = lo + (hi - lo) * 0.618;
    if (at(m) < at(n)) hi = n; else lo = m;
  }
  return at((lo + hi) / 2);
};
/** Rounder at the back than the front, so the face sits flush instead of bulging. */
const skull = (x: number, y: number, z: number) =>
  ellipsoid(x, y - SKULL.y, z, SKULL.size[0], SKULL.size[1], z > 0 ? FACE_DEPTH : SKULL.size[2]);
const FACE_DEPTH = 0.8;
/** Yellow flames growing straight up out of the forehead and temples. */
const YELLOW: Tongue[] = [
  { path: [vec(0, 1.3, 0.26), vec(-0.34, 2.1, 0.5), vec(0.02, 2.86, 0.4)], r: 0.66 },
  { path: [vec(-0.5, 1.2, 0.24), vec(-0.92, 1.8, 0.4), vec(-0.66, 2.42, 0.32)], r: 0.52 },
  { path: [vec(0.5, 1.2, 0.24), vec(0.9, 1.72, 0.4), vec(0.72, 2.3, 0.32)], r: 0.52 },
  { path: [vec(-0.82, 0.92, 0.12), vec(-1.3, 1.2, 0.18), vec(-1.2, 1.76, 0.12)], r: 0.42 },
  { path: [vec(0.82, 0.92, 0.12), vec(1.3, 1.16, 0.18), vec(1.22, 1.68, 0.12)], r: 0.42 },
];
const gold = (x: number, y: number, z: number) =>
  blend(skull(x, y, z), YELLOW.reduce((d, t) => blend(d, lick(x, y, z, t), 0.05), 1e9), 0.22);

/* ── Red hood ──────────────────────────────────────────────── */

/** Edge of the face opening, unrolled: how far round the head, then height. */
const EDGE: [number, number][] = [
  [0, 0.15], [0.5, 0.19], [1.0, 0.38], [1.34, 0.72], [1.5, 1.3], [1.3, 1.9], [1.1, 3.4],
  [-1.1, 3.4], [-1.3, 1.9], [-1.5, 1.3], [-1.34, 0.72], [-1.0, 0.38], [-0.5, 0.19],
];
/** The same edge with each side bowed a little. */
const OPENING = EDGE.flatMap(([x, y], i) => {
  const [u, v] = EDGE[(i + 1) % EDGE.length];
  const bow = 0.02;
  return Array.from({ length: 6 }, (_, s): [number, number] => {
    const t = s / 6, b = 4 * t * (1 - t) * bow;
    return [x + (u - x) * t + (v - y) * b, y + (v - y) * t - (u - x) * b];
  });
});
/** Negative inside the face opening. */
const opening = (x: number, y: number, z: number) => {
  // The head narrows towards the top, so the same angle covers less ground there.
  const px = Math.atan2(x, z + 0.08) * (1.2 - 0.85 * smooth(y, 0.95, 3.0)), py = y;
  let d = 1e9, inside = false;
  for (let i = 0, j = OPENING.length - 1; i < OPENING.length; j = i++) {
    const [ax, ay] = OPENING[i], [bx, by] = OPENING[j];
    const ex = bx - ax, ey = by - ay, wx = px - ax, wy = py - ay;
    const t = min(1, max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey)));
    d = min(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2);
    if (ay > py !== by > py && px < ((bx - ax) * (py - ay)) / (by - ay) + ax) inside = !inside;
  }
  return (inside ? -1 : 1) * Math.sqrt(d);
};
/** Lower edge of the hood: under the chin in front, lifting to show the golden back of the head. */
const hem = (x: number, z: number) => -0.2 + 0.72 * smooth(abs(Math.atan2(x, z)) / PI, 0.12, 0.95);

const TONGUES: Tongue[] = [
  // The mass of the flame, so the tongues grow out of one body instead of standing apart
  { path: [vec(0, 1.1, -0.24), vec(0, 1.9, -0.28), vec(0, 2.85, -0.32)], r: 1.2 },
  // Crown, rising right behind the yellow
  { path: [vec(-0.1, 1.6, -0.12), vec(-0.86, 2.7, -0.08), vec(-0.05, 3.85, -0.3)], r: 0.98 },
  { path: [vec(0.5, 1.45, -0.12), vec(1.24, 2.25, -0.08), vec(0.84, 3.12, -0.26)], r: 0.76 },
  { path: [vec(-0.7, 1.15, -0.1), vec(-1.6, 1.8, -0.08), vec(-1.32, 2.68, -0.24)], r: 0.68 },
  // Sides
  { path: [vec(0.8, 0.85, -0.12), vec(1.72, 1.28, -0.1), vec(1.56, 2.08, -0.24)], r: 0.6 },
  { path: [vec(-0.82, 0.68, -0.1), vec(-1.7, 0.88, -0.08), vec(-1.68, 1.52, -0.2)], r: 0.52 },
  // Back
  { path: [vec(0.05, 1.2, -0.5), vec(0.15, 2.15, -1.05), vec(0.32, 3.2, -0.85)], r: 0.82 },
  { path: [vec(-0.42, 0.9, -0.5), vec(-0.95, 1.65, -1.05), vec(-0.72, 2.55, -0.92)], r: 0.68 },
  { path: [vec(0.5, 0.86, -0.5), vec(1.05, 1.45, -1.02), vec(0.9, 2.3, -0.92)], r: 0.64 },
  { path: [vec(0.03, 0.78, -0.62), vec(0.08, 1.2, -1.36), vec(0.0, 1.95, -1.28)], r: 0.56 },
];
const licks = (x: number, y: number, z: number) => TONGUES.reduce((d, t) => blend(d, lick(x, y, z, t), 0.13), 1e9);
const red = (x: number, y: number, z: number) => {
  const away = max(-opening(x, y, z), hem(x, z) - y);
  // Puffs up from its edges like the poster's soft vinyl.
  const hood = cut(skull(x, y, z) - 0.06 - 0.13 * smooth(-away, 0, 0.32), away, 0.09);
  return blend(hood, licks(x, y, z), 0.2);
};

/* ── Face ──────────────────────────────────────────────────── */

/** Point on the front of the golden head. */
const front = (x: number, y: number) => {
  let z = 1.6;
  for (let i = 0; i < 60; i++) z -= gold(x, y, z) * 0.8;
  return vec(x, y, z);
};
const normalAt = (p: THREE.Vector3, e = 0.01) => vec(
  gold(p.x + e, p.y, p.z) - gold(p.x - e, p.y, p.z), gold(p.x, p.y + e, p.z) - gold(p.x, p.y - e, p.z), gold(p.x, p.y, p.z + e) - gold(p.x, p.y, p.z - e)
).normalize();

export const EYE_SIZE = [0.3, 0.345, 0.15];
const EYES = [-0.49, 0.49].map((x) => front(x, 1.0));
const eyes = (x: number, y: number, z: number) => min(...EYES.map((e) => ellipsoid(x - e.x, y - e.y, z - e.z, 0.3, 0.345, 0.2)));

const TOP = 0.6;
const smile = (x: number, y: number) => cut(ellipsoid(x, y - TOP, 0, 0.27, 0.35, 9), y - TOP + 0.035 - 0.35 * x * x, 0.05);
const tooth = (x: number, y: number) => cut(smile(x, y) + 0.022, TOP - 0.13 + 0.3 * x * x - y, 0.02);
const tongue = (x: number, y: number) => cut(smile(x, y) + 0.018, ellipsoid(x, y - 0.27, 0, 0.17, 0.13, 9), 0.02);

/* ── Paint ─────────────────────────────────────────────────── */

const skin = rgb(SKIN), yellow = rgb("#FFCB3A"), orange = rgb("#F5832B"), scarlet = rgb("#E3212A"), deep = rgb("#AE0E17");
const whole = (x: number, y: number, z: number) => min(gold(x, y, z), red(x, y, z), eyes(x, y, z));
/** How open the surface is to light: 1 in the open, 0 deep in a fold. */
const light = (p: THREE.Vector3, n: THREE.Vector3) => {
  let hidden = 0, weight = 1;
  for (const d of [0.03, 0.08, 0.16, 0.28, 0.42]) {
    hidden += weight * max(0, d - whole(p.x + n.x * d, p.y + n.y * d, p.z + n.z * d)) / d;
    weight *= 0.72;
  }
  return 1 - min(1, hidden * 0.42);
};
const shaded = (c: THREE.Color, shade: number[], open: number) =>
  c.setRGB(c.r * (shade[0] + (1 - shade[0]) * open), c.g * (shade[1] + (1 - shade[1]) * open), c.b * (shade[2] + (1 - shade[2]) * open), THREE.LinearSRGBColorSpace);

const paintGold = (p: THREE.Vector3, n: THREE.Vector3) => {
  const edge = opening(p.x, p.y, p.z);
  const c = yellow.clone();
  // Yellow warms towards the flames, and is plain skin once outside the opening.
  c.lerp(orange, 0.5 * smooth(edge, -0.42, 0) * (1 - smooth(p.y, 0.8, 1.3)));
  // The golden flame that holds the face: round below, rising to a point between his brows.
  const inner = p.z > 0 ? blend(ellipsoid(p.x, p.y - 0.82, 0, 0.98, 0.66, 9), limb(p.x, p.y, 0, vec(0.04, 1.2, 0), vec(-0.06, 2.2, 0), 0.5, 0.02), 0.3) : 9;
  c.lerp(skin, max(1 - smooth(inner, -0.02, 0.025), smooth(edge, 0, 0.08) * (1 - smooth(p.y, 0.7, 1.1))));
  return shaded(c, [0.78, 0.36, 0.12], light(p, n));
};
const paintRed = (p: THREE.Vector3, n: THREE.Vector3) => {
  const c = deep.clone().lerp(scarlet, smooth(p.y, -0.3, 1.2) * 0.65 + 0.35);
  return shaded(c, [0.5, 0.12, 0.12], light(p, n));
};
const flat = (hex: string) => () => rgb(hex);

const faceBox = { cell: 0.0135, low: [-0.34, 0.16, 0.35] as [number, number, number], high: [0.34, 0.68, 1.35] as [number, number, number] };
const inlay = (shape: (x: number, y: number) => number, raise: number, hex: string) =>
  sculpt((x, y, z) => cut(cut(gold(x, y, z) - raise, shape(x, y), 0.02), -(gold(x, y, z) + 0.05), 0.01), { ...faceBox, paint: flat(hex), hidden: (p) => gold(p.x, p.y, p.z) < -0.006 });

export const sculptHead = () => ({
  parts: {
    gold: sculpt(gold, { cell: 0.03, low: [-1.65, -0.2, -1.3], high: [1.65, 3.05, 1.4], paint: paintGold, hidden: (p) => red(p.x, p.y, p.z) < -0.07 }),
    red: sculpt(red, { cell: 0.028, low: [-2.15, -0.4, -1.9], high: [2.15, 3.95, 1.5], paint: paintRed, hidden: (p) => gold(p.x, p.y, p.z) < -0.07 }),
    mouth: inlay(smile, 0.008, "#7C1512"),
    teeth: inlay(tooth, 0.02, "#FFF4E6"),
    tongue: inlay(tongue, 0.018, "#E8483C"),
  },
  /** Where the eyes and brows sit, and which way the surface faces there. */
  eyes: EYES.map((at) => ({ at: at.toArray(), out: normalAt(at).toArray() })),
  brows: [-0.5, 0.5].map((x) => front(x, 1.47)).map((at) => ({ at: at.toArray(), out: normalAt(at).toArray() })),
  mouth: front(0, 0.45).toArray(),
});

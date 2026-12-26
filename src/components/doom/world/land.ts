import * as THREE from "three";
import { layCracks, seeded } from "@/components/three/world/rock";

const { smoothstep: ss, lerp } = THREE.MathUtils;
const hash = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x: number, z: number) => {
  const ix = Math.floor(x), iz = Math.floor(z), fx = ss(x - ix, 0, 1), fz = ss(z - iz, 0, 1);
  return lerp(lerp(hash(ix, iz), hash(ix + 1, iz), fx), lerp(hash(ix, iz + 1), hash(ix + 1, iz + 1), fx), fz);
};
const rough = (x: number, z: number) => noise(x, z) * 0.6 + noise(x * 2.3 + 7, z * 2.3) * 0.28 + noise(x * 5.1, z * 5.1 + 3) * 0.12;

/** A sheet of rock through a grid of points, in facets. */
function sheet(cols: number, rows: number, at: (c: number, r: number) => [number, number, number], crack: number, turn = 0) {
  const pts: [number, number, number][] = [], w = cols + 1, pos = new Float32Array(rows * cols * 18);
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) pts.push(at(c, r));
  for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const a = r * w + c, b = a + 1, d = a + w, e = d + 1;
    for (const n of (r + c) % 2 ? [a, d, b, b, d, e] : [a, d, e, a, e, b]) { pos.set(pts[n], i); i += 3; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  layCracks(g, crack);
  // Turned, so that the pattern never repeats along a level line.
  const uv = g.attributes.aCrack as THREE.BufferAttribute, [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, u * cos - v * sin, u * sin + v * cos); }
  g.computeBoundingSphere();
  return g;
}

const kept = new Map<string, { key: string; geo: THREE.BufferGeometry }>();
/** The last shape made under this name, as long as it would come out the same. Building them is slow on a phone. */
export function keep(name: string, make: () => THREE.BufferGeometry, ...from: number[]) {
  const key = from.map((n) => n.toFixed(3)).join(), old = kept.get(name);
  if (old?.key === key) return old.geo;
  old?.geo.dispose();
  const geo = make();
  kept.set(name, { key, geo });
  return geo;
}
/** Lets go of what the graphics card holds of them. The shapes themselves stay for the next visit. */
export const release = () => kept.forEach(({ geo }) => geo.dispose());

/** How far the crust reaches down under Igno's feet. */
export const CRUST = 3.6;
/** The top of the world: a scorched plain that breaks off in front of him. `x` is where he stands. */
export function crust(foot: number, x: number) {
  const r = seeded(41);
  // Across the plain towards us, over the broken edge, and back underneath.
  const run: [z: number, y: number][] = [[-34, 0], [-27, 0], [-21, 0], [-16, 0], [-12, 0], [-9, 0], [-6.5, 0], [-4.5, 0], [-3, 0], [-1.6, 0], [-0.3, 0], [0.9, 0], [2, 0], [2.7, -0.14], [2.75, -0.7], [2.4, -1.35], [1.9, -2], [1.1, -2.65], [0, -3.1], [-2.4, -3.5], [-6, -3.6], [-13, -3.6]];
  // Finer where it is close to us.
  const COLS = 112, rows = [...Array(9).keys(), ...Array.from({ length: 25 }, (_, i) => 9 + i / 2)];
  return sheet(COLS, rows.length - 1, (c, n) => {
    const row = rows[n], from = run[Math.floor(row)], to = run[Math.ceil(row)], z0 = (from[0] + to[0]) / 2, y0 = (from[1] + to[1]) / 2, wide = 1 + Math.max(0, -z0) * 0.045;
    const px = (c / COLS - 0.5) * 44 * wide + (r() - 0.5) * 0.24, top = row < 13;
    const clear = ss(Math.hypot((px - x) * 0.8, z0 * 0.9), 2.6, 5.5), far = ss(-z0, 9, 32);
    const y = top ? clear * (rough(px * 0.34, z0 * 0.3) - 0.38) * 1.25 + far * (rough(px * 0.11 + 4, z0 * 0.05) ** 1.6) * 13 * ss(Math.abs(px - x * 2), 2, 16) : (rough(px * 0.8, row) - 0.5) * 0.9 * (row > 14 ? 1 : 0.3);
    const lip = row >= 11 && row < 19 ? (rough(px * 0.45, 9) - 0.5) * 2.3 + (rough(px * 1.7, row * 0.7) - 0.5) * 0.8 : 0;
    return [px, foot + y0 + y, z0 + lip + (r() - 0.5) * 0.2];
  }, 0.125, 0.62);
}

/** One wall of the chasm, all the way down. It starts where the page's content ends, and comes towards us to the edge of the screen. */
export function cliff(side: 1 | -1, top: number, bottom: number, edge: (z: number) => number, inner: number, detail: number) {
  const COLS = Math.round(13 * detail), rows = Math.min(300, Math.ceil((top - bottom) / (0.62 / detail))), r = seeded(side > 0 ? 71 : 139);
  return sheet(COLS, rows, (c, row) => {
    const u = c / COLS, y = lerp(top, bottom, row / rows) + (r() - 0.5) * 0.3, s = side * 9;
    const ledge = rough(y * 0.42 + s, u * 2.2), z = lerp(-15, 2.2, u ** 0.9) + (rough(y * 0.6, u * 4 + s) - 0.5) * 3.2 * (1 - u * 0.5);
    const x = edge(z) * lerp(inner, 1.06, u ** 1.15) + (ledge - 0.52) * (1.5 + (1 - u) * 1.8);
    return [side * x, y, z];
  }, 0.13, 0.4 * side);
}

/**
 * The lake at the bottom. Its surface comes towards us to an uneven lip, and from there the lava runs down out of sight.
 * So it has a body from every height, also when we look at it level or from below. `aRun` is the way the lava has come.
 */
export function pool(edge: (z: number) => number) {
  const COLS = 84, FLAT = 14, LIP = 9, FALL = 9, rows = FLAT + LIP + FALL, w = COLS + 1;
  const pos = new Float32Array(w * (rows + 1) * 3), run = new Float32Array(w * (rows + 1)), index: number[] = [];
  for (let r = 0, i = 0; r <= rows; r++) for (let c = 0; c <= COLS; c++, i++) {
    // How far this part of the lip reaches out and hangs down.
    const u = (c / COLS - 0.5) * 2, x0 = u * edge(1.5) * 1.25, out = (rough(x0 * 0.5 + 20, 2.7) - 0.5) * 2.4, sag = (rough(x0 * 0.62 + 5, 8.1) - 0.5) * 0.9, round = 1.15;
    let y = 0, z = 0, way = 0;
    if (r <= FLAT) { const k = r / FLAT; z = lerp(-19, 1.4, k); y = sag * k ** 6; z += out * k ** 4; way = z; }
    else {
      const a = (Math.min(r - FLAT, LIP) / LIP) * (Math.PI / 2), down = Math.max(0, r - FLAT - LIP) / FALL;
      z = 1.4 + out + Math.sin(a) * round + down * 0.5;
      y = sag - (1 - Math.cos(a)) * round - down * 9;
      way = 1.4 + out + a * round + down * 9;
    }
    pos.set([u * edge(Math.min(z, 1.5)) * 1.25, y, z], i * 3);
    run[i] = way;
    if (r < rows && c < COLS) index.push(i, i + w, i + 1, i + 1, i + w, i + w + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aRun", new THREE.BufferAttribute(run, 1));
  g.setIndex(index);
  g.computeBoundingSphere();
  return g;
}

/** The far wall, deep in the haze. */
export function backdrop(top: number, bottom: number, half: number) {
  const r = seeded(17), rows = Math.min(120, Math.ceil((top - bottom) / 2)), COLS = 22;
  return sheet(COLS, rows, (c, row) => {
    const x = (c / COLS - 0.5) * 2 * half + (r() - 0.5), y = lerp(top, bottom, row / rows) + (r() - 0.5);
    return [x, y, -17.5 + rough(x * 0.22, y * 0.2) * 5 - (1 - Math.abs(x) / half) * 3];
  }, 0.06);
}

import * as THREE from "three";

/** Distance to a shape: negative inside, positive outside. */
export type Shape = (x: number, y: number, z: number) => number;

const { max, min, abs, sqrt } = Math;
export const hypot = (x: number, y: number, z: number) => sqrt(x * x + y * y + z * z);
export const smooth = THREE.MathUtils.smoothstep;

export const ellipsoid = (x: number, y: number, z: number, rx: number, ry: number, rz: number) => {
  const a = hypot(x / rx, y / ry, z / rz), b = hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return b < 1e-6 ? -min(rx, ry, rz) : (a * (a - 1)) / b;
};
/** Melts two shapes together over a distance k. */
export const blend = (a: number, b: number, k: number) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - (h * h * k) / 4;
};
/** Keeps only what is in both, with a rounded edge. */
export const cut = (a: number, b: number, k: number) => -blend(-a, -b, k);
/** Tapered limb from a to b, seamless where the round ends meet the sides. */
export const limb = (x: number, y: number, z: number, a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number) => {
  const bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z, px = x - a.x, py = y - a.y, pz = z - a.z;
  const long = bx * bx + by * by + bz * bz, taper = ra - rb, slope = long - taper * taper;
  const along = px * bx + py * by + pz * bz, rest = along - long;
  const side = (px * long - bx * along) ** 2 + (py * long - by * along) ** 2 + (pz * long - bz * along) ** 2;
  const k = Math.sign(taper) * taper * taper * side;
  if (Math.sign(rest) * slope * rest * rest * long > k) return sqrt(side + rest * rest * long) / long - rb;
  if (Math.sign(along) * slope * along * along * long < k) return sqrt(side + along * along * long) / long - ra;
  return (sqrt((side * slope) / long) + along * taper) / long - ra;
};

export interface Sculpted { position: number[]; normal: number[]; color: number[]; skinIndex: number[]; skinWeight: number[]; index: number[] }

interface Options {
  cell: number;
  low: [number, number, number];
  high: [number, number, number];
  /** sRGB colour at a point on the surface. */
  paint?: (p: THREE.Vector3, n: THREE.Vector3) => THREE.Color;
  /** Bones and weights at a point on the surface. */
  bind?: (p: THREE.Vector3) => { bones: number[]; weights: number[] };
  /** True where the surface is buried in another part and never seen. */
  hidden?: (p: THREE.Vector3) => boolean;
}

/** Turns a shape into a smooth mesh (surface nets, settled onto the exact surface). */
export function sculpt(shape: Shape, { cell, low, high, paint, bind, hidden }: Options): Sculpted {
  const BLOCK = 6;
  const [nx, ny, nz] = low.map((l, a) => Math.ceil((high[a] - l) / cell) + 1);
  const field = new Float32Array(nx * ny * nz);
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  for (let bk = 0; bk < nz; bk += BLOCK) for (let bj = 0; bj < ny; bj += BLOCK) for (let bi = 0; bi < nx; bi += BLOCK) {
    const h = BLOCK / 2;
    const mid = shape(low[0] + (bi + h) * cell, low[1] + (bj + h) * cell, low[2] + (bk + h) * cell);
    const far = abs(mid) > BLOCK * cell * 1.6;
    for (let k = bk; k < min(nz, bk + BLOCK); k++) for (let j = bj; j < min(ny, bj + BLOCK); j++) for (let i = bi; i < min(nx, bi + BLOCK); i++)
      field[at(i, j, k)] = far ? mid : shape(low[0] + i * cell, low[1] + j * cell, low[2] + k * cell);
  }

  const out: Sculpted = { position: [], normal: [], color: [], skinIndex: [], skinWeight: [], index: [] };
  const vertexOf = new Int32Array(nx * ny * nz).fill(-1);
  const buried: boolean[] = [];
  const corner = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c & 1, (c >> 1) & 1, c >> 2]);
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const p = new THREE.Vector3(), n = new THREE.Vector3(), v = new Float32Array(8);
  const slope = (e: number) => {
    const a = shape(p.x + e, p.y - e, p.z - e), b = shape(p.x - e, p.y - e, p.z + e);
    const c = shape(p.x - e, p.y + e, p.z - e), d = shape(p.x + e, p.y + e, p.z + e);
    return n.set(a - b - c + d, -a - b + c + d, -a + b - c + d).divideScalar(4 * e);
  };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let inside = 0;
    for (let c = 0; c < 8; c++) if ((v[c] = field[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]) <= 0) inside++;
    if (inside === 0 || inside === 8) continue;
    p.set(0, 0, 0);
    let hits = 0;
    for (const [a, b] of edges) {
      if (v[a] > 0 === v[b] > 0) continue;
      const f = v[a] / (v[a] - v[b]), A = corner[a], B = corner[b];
      p.x += A[0] + (B[0] - A[0]) * f; p.y += A[1] + (B[1] - A[1]) * f; p.z += A[2] + (B[2] - A[2]) * f;
      hits++;
    }
    p.divideScalar(hits);
    p.set(low[0] + (i + p.x) * cell, low[1] + (j + p.y) * cell, low[2] + (k + p.z) * cell);
    for (let pass = 0; pass < 3; pass++) {
      const d = shape(p.x, p.y, p.z);
      slope(0.004);
      p.addScaledVector(n, -THREE.MathUtils.clamp(d / max(0.25, n.lengthSq()), -cell, cell));
    }
    slope(cell * 0.35).normalize();
    vertexOf[at(i, j, k)] = out.position.length / 3;
    out.position.push(p.x, p.y, p.z);
    out.normal.push(n.x, n.y, n.z);
    if (paint) out.color.push(...paint(p, n).toArray());
    if (bind) { const b = bind(p); out.skinIndex.push(...b.bones); out.skinWeight.push(...b.weights); }
    buried.push(hidden?.(p) ?? false);
  }
  const tri = (a: number, b: number, c: number) => { if (!(buried[a] && buried[b] && buried[c])) out.index.push(a, b, c); };
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (flip) { tri(a, c, b); tri(a, d, c); } else { tri(a, b, c); tri(a, c, d); }
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const inside = field[at(i, j, k)] <= 0;
    if (inside !== field[at(i + 1, j, k)] <= 0) quad(vertexOf[at(i, j - 1, k - 1)], vertexOf[at(i, j, k - 1)], vertexOf[at(i, j, k)], vertexOf[at(i, j - 1, k)], !inside);
    if (inside !== field[at(i, j + 1, k)] <= 0) quad(vertexOf[at(i - 1, j, k - 1)], vertexOf[at(i - 1, j, k)], vertexOf[at(i, j, k)], vertexOf[at(i, j, k - 1)], !inside);
    if (inside !== field[at(i, j, k + 1)] <= 0) quad(vertexOf[at(i - 1, j - 1, k)], vertexOf[at(i, j - 1, k)], vertexOf[at(i, j, k)], vertexOf[at(i - 1, j, k)], !inside);
  }
  return out;
}

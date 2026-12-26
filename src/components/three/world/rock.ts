import * as THREE from "three";

/** Same "random" numbers every time, so the landscape never changes between visits. */
export const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

const smooth = THREE.MathUtils.smoothstep;

/* ── Lava seams ────────────────────────────────────────────── */

/** What the whole landscape shares. The landing timeline drives it. */
export const createLava = () => ({
  /** How brightly the seams burn. About 0.6 at rest, 1.6 when the match is struck. */
  uHeat: { value: 0 },
  /** How far from the centre the fire has reached. */
  uFront: { value: 0 },
  uTime: { value: 0 },
});
export type Lava = ReturnType<typeof createLava>;

let cracks: THREE.DataTexture | undefined;
/** Tiling crack pattern. Red is the distance to the nearest crack, green decides which parts of the rock have any. */
export function crackTexture() {
  if (cracks) return cracks;
  const N = 320, CELLS = 7, rand = seeded(2027);
  const points = Array.from({ length: CELLS * CELLS }, () => [rand(), rand()]);
  const data = new Uint8Array(N * N * 4);
  const TAU = Math.PI * 2;
  for (let py = 0; py < N; py++) {
    for (let px = 0; px < N; px++) {
      const u = px / N, v = py / N;
      // Wobble the lookup so the cracks are not straight.
      const x = (u + 0.012 * Math.sin(TAU * (v * 5 + 0.3)) + 0.007 * Math.sin(TAU * (v * 13 + u * 4))) * CELLS;
      const y = (v + 0.012 * Math.sin(TAU * (u * 4 + 0.7)) + 0.007 * Math.sin(TAU * (u * 11 - v * 3))) * CELLS;
      const cx = Math.floor(x), cy = Math.floor(y);
      let a = 9, b = 9;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const [ox, oy] = points[((cy + j + CELLS) % CELLS) * CELLS + ((cx + i + CELLS) % CELLS)];
        const dx = cx + i + ox - x, dy = cy + j + oy - y, d = Math.sqrt(dx * dx + dy * dy);
        if (d < a) { b = a; a = d; } else if (d < b) b = d;
      }
      const mask = 0.5 + 0.25 * Math.sin(TAU * (u + 2 * v) + 1) + 0.25 * Math.sin(TAU * (2 * u - v) + 4);
      const at = (py * N + px) * 4;
      data[at] = Math.min(255, (b - a) * 255);
      data[at + 1] = mask * 255;
      data[at + 3] = 255;
    }
  }
  cracks = new THREE.DataTexture(data, N, N);
  cracks.wrapS = cracks.wrapT = THREE.RepeatWrapping;
  cracks.magFilter = THREE.LinearFilter;
  cracks.minFilter = THREE.LinearMipmapLinearFilter;
  cracks.generateMipmaps = true;
  cracks.anisotropy = 4;
  cracks.needsUpdate = true;
  return cracks;
}

/** Dark faceted stone with molten seams. `amount` is the share of the surface that is cracked. */
export function lavaRock(lava: Lava, { color = "#0F3743", amount = 0.5, glow = 1 } = {}) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.82, envMapIntensity: 0.55, flatShading: true });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, lava, { uCracks: { value: crackTexture() } });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 aCrack; varying vec2 vCrack; varying vec3 vAt;")
      .replace("#include <project_vertex>", `#include <project_vertex>
        vec4 at = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          at = instanceMatrix * at;
        #endif
        vAt = (modelMatrix * at).xyz;
        vCrack = aCrack;`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D uCracks; uniform float uHeat; uniform float uFront; uniform float uTime; varying vec2 vCrack; varying vec3 vAt;")
      .replace("#include <emissivemap_fragment>", `
        vec3 crack = texture2D(uCracks, vCrack).rgb;
        // Hotter fire opens more of the seams.
        float more = max(0.0, uHeat - 0.62) * 0.28;
        float some = smoothstep(${(1 - amount).toFixed(2)} - more, ${(1.25 - amount).toFixed(2)} - more, crack.g);
        float reach = smoothstep(0.0, 7.0, uFront - length(vAt.xz));
        float edge = smoothstep(9.0, 0.0, abs(uFront - length(vAt.xz)) * 1.4) * step(uFront, 58.0);
        float hot = uHeat * some * reach * (0.82 + 0.18 * sin(uTime * 1.6 + vAt.x * 0.5 + crack.g * 9.0)) * (1.0 + edge * 1.2) * smoothstep(-24.0, -4.0, vAt.z) * ${glow.toFixed(2)};
        float line = 1.0 - smoothstep(0.015, 0.06, crack.r);
        float core = 1.0 - smoothstep(0.0, 0.026, crack.r);
        float halo = pow(1.0 - smoothstep(0.0, 0.42, crack.r), 2.0);
        diffuseColor.rgb *= 1.0 - 0.75 * line * some;
        totalEmissiveRadiance += (vec3(1.0, 0.2, 0.02) * line * 1.25 + vec3(1.0, 0.5, 0.1) * core * 0.9 + vec3(0.8, 0.13, 0.01) * halo * 0.2) * hot;`);
  };
  mat.customProgramCacheKey = () => `lava-${amount}-${glow}`;
  return mat;
}

/** Crack coordinates laid flat on whichever way each triangle faces. */
export function layCracks(geo: THREE.BufferGeometry, scale: number) {
  // Written out in plain numbers. It runs over every triangle of the land while a page is opening.
  const p = geo.attributes.position.array, normal = new Float32Array(p.length), uv = new Float32Array((p.length / 3) * 2);
  for (let i = 0; i < p.length; i += 9) {
    const cx = p[i + 6] - p[i + 3], cy = p[i + 7] - p[i + 4], cz = p[i + 8] - p[i + 5];
    const ax = p[i] - p[i + 3], ay = p[i + 1] - p[i + 4], az = p[i + 2] - p[i + 5];
    const nx = cy * az - cz * ay, ny = cz * ax - cx * az, nz = cx * ay - cy * ax, long = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    const x = Math.abs(nx), y = Math.abs(ny), z = Math.abs(nz), flat = y >= x && y >= z;
    const from = !flat && x >= z ? 2 : 0, to = flat ? 2 : 1;
    for (let k = 0; k < 9; k += 3) {
      normal[i + k] = nx / long; normal[i + k + 1] = ny / long; normal[i + k + 2] = nz / long;
      const at = ((i + k) / 3) * 2;
      uv[at] = p[i + k + from] * scale;
      uv[at + 1] = p[i + k + to] * scale;
    }
  }
  geo.setAttribute("aCrack", new THREE.BufferAttribute(uv, 2));
  geo.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  return geo;
}

/* ── Shapes ────────────────────────────────────────────────── */

/** A boulder about 1 unit in radius, cut by random planes the way real stone splits. `top` slices it flat to stand things on. */
export function boulder(seed: number, { top, crackScale = 0.16 }: { top?: number; crackScale?: number } = {}) {
  const rand = seeded(seed);
  const planes = Array.from({ length: 15 }, () => {
    const n = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize();
    return { n, d: 0.62 + rand() * 0.34 };
  });
  if (top !== undefined) planes.push({ n: new THREE.Vector3(0, 1, 0), d: top });
  const geo = new THREE.IcosahedronGeometry(1, 7);
  const pos = geo.attributes.position, p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i).normalize();
    let r = 1.05;
    for (const { n, d } of planes) {
      const facing = p.dot(n);
      if (facing > 0.01) r = Math.min(r, d / facing);
    }
    pos.setXYZ(i, p.x * r, p.y * r, p.z * r);
  }
  return layCracks(geo, crackScale);
}

/** Value noise, 0 to 1. */
const noise = (() => {
  const hash = (x: number, z: number) => {
    const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  return (x: number, z: number) => {
    const ix = Math.floor(x), iz = Math.floor(z), fx = smooth(x - ix, 0, 1), fz = smooth(z - iz, 0, 1);
    const mix = THREE.MathUtils.lerp;
    return mix(mix(hash(ix, iz), hash(ix + 1, iz), fx), mix(hash(ix, iz + 1), hash(ix + 1, iz + 1), fx), fz);
  };
})();
const ridged = (x: number, z: number) => 1 - Math.abs(noise(x, z) * 2 - 1);

/** Height of the ground. Low under the table and the runway, rising into hills at the sides and mountains far behind. */
export function groundAt(x: number, z: number) {
  const ax = Math.abs(x);
  const far = smooth(-z, 14, 42), side = smooth(ax, 9, 24);
  const rough = ridged(x * 0.13 + 3, z * 0.15) * 0.7 + ridged(x * 0.31, z * 0.33 + 9) * 0.3;
  const open = smooth(ax, 3.5, 13);
  return -6 + rough * 1.3 + side * (0.3 + rough * 2.4) + far * open * (ridged(x * 0.085 + 1.7, z * 0.05) ** 1.5 * 6.2 + rough * 1.5);
}

export function ground() {
  const W = 118, D = 60, cols = 96, rows = 50, rand = seeded(77);
  const plane = new THREE.PlaneGeometry(W, D, cols, rows).rotateX(-Math.PI / 2).translate(0, 0, 9 - D / 2);
  const pos = plane.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    // Nudged off the grid, or the facets line up in rows.
    const x = pos.getX(i) + (rand() - 0.5) * 0.95, z = pos.getZ(i) + (rand() - 0.5) * 0.95;
    pos.setXYZ(i, x, groundAt(x, z), z);
  }
  return layCracks(plane.toNonIndexed(), 0.052);
}

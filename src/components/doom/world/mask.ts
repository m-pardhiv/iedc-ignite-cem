import * as THREE from "three";
import { crackTexture } from "@/components/three/world/rock";
import { hammered } from "./iron";
import { keep } from "./land";

/*
 * Igno's mask: forged iron, bent to fit the front of his head. It is a sheet of points pushed out
 * to the shape of his face plus the mask's own ridges, and the eye openings are cut by the shader.
 * Everything is in the space of his head, so it can hang there as it is.
 */
const { smoothstep: ss, clamp, lerp } = THREE.MathUtils;
const RIM: [y: number, half: number][] = [[-0.02, 0.2], [0.1, 0.38], [0.3, 0.58], [0.55, 0.77], [0.85, 0.92], [1.15, 0.95], [1.4, 0.86], [1.58, 0.62], [1.7, 0.2]];
/** Half as wide as the mask is at this height. */
const halfWidth = (y: number) => {
  if (y <= RIM[0][0]) return RIM[0][1];
  for (let i = 1; i < RIM.length; i++) if (y <= RIM[i][0]) {
    const [y0, a] = RIM[i - 1], [y1, b] = RIM[i];
    return lerp(a, b, (y - y0) / (y1 - y0));
  }
  return RIM[RIM.length - 1][1];
};
export const EYE = { x: 0.47, y: 0.985, tilt: 0.26, half: [0.31, 0.155] as const };
const eyeAt = (x: number, y: number) => {
  const dx = Math.abs(x) - EYE.x, dy = y - EYE.y, c = Math.cos(EYE.tilt), s = Math.sin(EYE.tilt);
  const u = Math.abs(dx * c + dy * s) - EYE.half[0] + 0.07, v = Math.abs(-dx * s + dy * c) - EYE.half[1] + 0.07;
  return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0) - 0.07;
};
const RIVETS: [number, number][] = [[0.79, 1.24], [0.8, 0.72], [0.62, 0.46], [0.44, 0.25], [0.6, 1.47], [0.16, 1.5], [0.3, 0.12]];

/** The mask's own relief on top of the shape of the face. */
function relief(x: number, y: number) {
  const ax = Math.abs(x), eye = eyeAt(x, y);
  let h = 0;
  // Nose, brow and the rim round the eyes.
  h += 0.15 * Math.exp(-((ax / 0.095) ** 2)) * ss(y, 0.55, 0.68) * (1 - ss(y, 0.98, 1.2));
  h += 0.075 * (1 - ss(eye, 0, 0.13)) * (y > EYE.y ? 1 : 0.45);
  h += 0.05 * Math.exp(-(((y - 1.27 - ax * 0.1) / 0.07) ** 2)) * (1 - ss(ax, 0.62, 0.86));
  // The plate over the mouth, standing proud, and a panel on the forehead.
  h += 0.075 * (1 - ss(Math.max((ax - 0.41 + (0.5 - y) * 0.12) * 1.1, Math.abs(y - 0.37) - 0.21), -0.012, 0.012));
  h += 0.035 * (1 - ss(Math.max(ax - 0.17 - (y - 1.3) * 0.35, 1.32 - y), -0.012, 0.012));
  // Cheeks: a groove down from the corner of the eye.
  h -= 0.035 * Math.exp(-(((ax - 0.56 - (0.75 - y) * -0.18) / 0.022) ** 2)) * ss(y, 0.36, 0.44) * (1 - ss(y, 0.74, 0.8));
  for (const [rx, ry] of RIVETS) {
    const dx = ax - rx, dy = y - ry, far = (dx * dx + dy * dy) / 0.0015;
    if (far < 1) h += 0.04 * Math.sqrt(1 - far);
  }
  // It curls back at the rim.
  h -= 0.14 * ss(ax / halfWidth(y), 0.84, 1.02) ** 2;
  return h;
}

/** How far out his face comes at each point, with a little room to spare. */
function faceDepth(parts: THREE.BufferGeometry[]) {
  const N = 40, SPAN = 2.4, X0 = -1.2, Y0 = -0.4, cell = SPAN / N;
  let grid = new Float32Array(N * N).fill(0.35);
  for (const g of parts) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i), cx = Math.floor((p.getX(i) - X0) / cell), cy = Math.floor((p.getY(i) - Y0) / cell);
      if (cx >= 0 && cy >= 0 && cx < N && cy < N) grid[cy * N + cx] = Math.max(grid[cy * N + cx], z);
    }
  }
  const pass = (join: (around: number[]) => number) => {
    const out = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const around: number[] = [];
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) around.push(grid[clamp(y + j, 0, N - 1) * N + clamp(x + i, 0, N - 1)]);
      out[y * N + x] = join(around);
    }
    grid = out;
  };
  pass((a) => Math.max(...a));
  for (let i = 0; i < 5; i++) pass((a) => a.reduce((s, v) => s + v, 0) / 9);
  return (x: number, y: number) => {
    const u = clamp((x - X0) / cell - 0.5, 0, N - 1.001), v = clamp((y - Y0) / cell - 0.5, 0, N - 1.001), i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
    const at = (a: number, b: number) => grid[b * N + a];
    return lerp(lerp(at(i, j), at(i + 1, j), fu), lerp(at(i, j + 1), at(i + 1, j + 1), fu), fv);
  };
}

/** The front sheet, then thinner copies behind it that give the cut edges their thickness. */
export const maskGeometry = (parts: THREE.BufferGeometry[]) => keep("mask", () => forgeMask(parts));
function forgeMask(parts: THREE.BufferGeometry[]) {
  const depth = faceDepth(parts), LAYERS = 6;
  const pos: number[] = [], uv: number[] = [], back: number[] = [], index: number[] = [];
  /** The copies behind are all the same shape, so it is worked out once. */
  const copy: number[] = [];
  for (let l = 0; l < LAYERS; l++) {
    const cols = l ? 40 : 112, rows = l ? 40 : 120, from = pos.length / 3;
    for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
      const y = lerp(-0.04, 1.7, r / rows), x = (c / cols * 2 - 1) * halfWidth(y);
      const n = r * (cols + 1) + c, z = l > 1 ? copy[n] : Math.max(0.42, depth(x, y)) + 0.09 + relief(x, y);
      if (l === 1) copy[n] = z;
      pos.push(x, y, z - l * 0.014);
      uv.push(x * 0.55 + 0.5, y * 0.55);
      back.push(l / (LAYERS - 1));
    }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const a = from + r * (cols + 1) + c, b = a + cols + 1;
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("aBack", new THREE.Float32BufferAttribute(back, 1));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** `heat` 0 to 1 is the furnace inside: the mouth and the cracks burn with it. */
export function maskMaterial(heat: { value: number }, color = "#b4bfbb") {
  const mat = new THREE.MeshStandardMaterial({ color, metalness: 0.62, roughness: 0.42, envMapIntensity: 1.25, bumpMap: hammered(), bumpScale: 1.5, side: THREE.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uFurnace: heat, uCracks: { value: crackTexture() } });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float aBack; varying float vBack; varying vec3 vMask;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvBack = aBack; vMask = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform float uFurnace; uniform sampler2D uCracks; varying float vBack; varying vec3 vMask;
        float eyeCut(vec2 p){
          vec2 d = vec2(abs(p.x) - ${EYE.x}, p.y - ${EYE.y});
          vec2 q = abs(vec2(d.x * ${Math.cos(EYE.tilt).toFixed(4)} + d.y * ${Math.sin(EYE.tilt).toFixed(4)}, -d.x * ${Math.sin(EYE.tilt).toFixed(4)} + d.y * ${Math.cos(EYE.tilt).toFixed(4)})) - vec2(${(EYE.half[0] - 0.07).toFixed(3)}, ${(EYE.half[1] - 0.07).toFixed(3)});
          return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.07;
        }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        float cut = eyeCut(vMask.xy);
        if (cut < 0.0) discard;
        // Seven slots over the mouth, with the fire showing through.
        vec2 slot = vec2(abs(fract(vMask.x / 0.1 + 0.5) - 0.5) * 0.1 - 0.025, abs(vMask.y - 0.37) - 0.115 + abs(vMask.x) * 0.12);
        float open = (1.0 - smoothstep(-0.004, 0.004, max(slot.x, slot.y))) * step(abs(vMask.x), 0.345);
        vec3 crack = texture2D(uCracks, vMask.xy * vec2(0.42, 0.36) + vec2(0.13, 0.52)).rgb;
        // One old break, running down from his left brow.
        float where = smoothstep(0.18, 0.5, vMask.x) * smoothstep(0.55, 0.9, vMask.y);
        float seam = (1.0 - smoothstep(0.012, 0.045, crack.r)) * where;
        // Soot gathers in the hollows, and the cut edges are dark.
        diffuseColor.rgb *= mix(1.0, 0.3, vBack) * (1.0 - 0.45 * smoothstep(0.05, 0.0, cut)) * (1.0 - 0.8 * max(open, seam));
        float grime = texture2D(bumpMap, vMask.xy * 0.31).r;
        diffuseColor.rgb *= 0.74 + 0.4 * grime;`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        float fire = 0.35 + uFurnace;
        totalEmissiveRadiance += (vec3(1.0, 0.24, 0.03) * open * (0.65 + 0.35 * smoothstep(0.5, 0.26, vMask.y)) + vec3(1.0, 0.3, 0.04) * seam) * fire * 1.25 * (1.0 - vBack);
        totalEmissiveRadiance += vec3(0.9, 0.2, 0.02) * smoothstep(0.075, 0.0, cut) * uFurnace * 0.55;`);
  };
  return mat;
}

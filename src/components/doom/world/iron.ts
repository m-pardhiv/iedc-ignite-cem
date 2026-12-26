import * as THREE from "three";
import { seeded } from "@/components/three/world/rock";

let dents: THREE.DataTexture | undefined;
/** Tiling hammer marks for forged iron, as heights. */
export function hammered() {
  if (dents) return dents;
  const N = 256, CELLS = 11, r = seeded(613), pts = Array.from({ length: CELLS * CELLS }, () => [r(), r(), r()]);
  const data = new Uint8Array(N * N * 4);
  for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
    const x = (px / N) * CELLS, y = (py / N) * CELLS, cx = Math.floor(x), cy = Math.floor(y);
    let near = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const p = pts[((cy + j + CELLS) % CELLS) * CELLS + ((cx + i + CELLS) % CELLS)];
      const dx = cx + i + p[0] - x, dy = cy + j + p[1] - y;
      near = Math.min(near, Math.sqrt(dx * dx + dy * dy) + p[2] * 0.15);
    }
    const at = (py * N + px) * 4, v = Math.min(1, near) * 205 + r() * 26;
    data[at] = data[at + 1] = data[at + 2] = v;
    data[at + 3] = 255;
  }
  dents = new THREE.DataTexture(data, N, N);
  dents.wrapS = dents.wrapT = THREE.RepeatWrapping;
  dents.magFilter = THREE.LinearFilter;
  dents.minFilter = THREE.LinearMipmapLinearFilter;
  dents.generateMipmaps = true;
  dents.anisotropy = 4;
  dents.needsUpdate = true;
  return dents;
}

/** Forged iron. Needs a geometry with uvs. */
export const iron = (color = "#77807e", extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, metalness: 0.86, roughness: 0.46, envMapIntensity: 1.15, bumpMap: hammered(), bumpScale: 1.6, ...extra });
/** Dull gold, for his clasps and trims. */
export const bronze = () => new THREE.MeshStandardMaterial({ color: "#c98a3c", metalness: 0.9, roughness: 0.36, envMapIntensity: 1.2 });

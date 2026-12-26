import * as THREE from "three";
import { crackTexture, seeded, type Lava } from "./rock";

/** How molten one letter is. The landing drives these. */
export interface Melt {
  /** 0 = cold stone, 1 = seams alight */
  burn: number;
  /** White-hot, right after a hit. */
  flare: number;
  /** How far the lava has run down the face. */
  flow: number;
  /** 0 = streams running, 1 = crusted over */
  cool: number;
  /** The splash thrown up at its foot, 0 when it is hit to 1 when it is over. */
  splash: number;
}
export const coldStone = (): Melt => ({ burn: 0, flare: 0, flow: 0, cool: 1, splash: 1 });
export const atRest = { burn: 1, flare: 0, flow: 1, cool: 1, splash: 1 };

/** How long a splash lasts, in seconds. */
export const SPLASH = 2.5;
/** Where a drop lands on a letter: across, up, its size (all in letter heights), and how long after the hit. */
export type Splat = [x: number, y: number, size: number, at: number];
/** The shader takes this many. Fewer are padded out with ones that never land. */
const SPLATS = 2;

const uniformsFor = () => ({ uBurn: { value: 0 }, uFlare: { value: 0 }, uFlow: { value: 0 }, uCool: { value: 1 }, uSince: { value: 99 } });
export type MeltUniforms = ReturnType<typeof uniformsFor>;
export const setMelt = (u: MeltUniforms, m: Melt, extra = 0) => {
  u.uBurn.value = m.burn;
  u.uFlare.value = Math.min(1.2, m.flare + extra);
  u.uFlow.value = m.flow;
  u.uCool.value = m.cool;
  u.uSince.value = m.splash < 1 ? m.splash * SPLASH : 99;
};

/** All letters share one shader. New each time this file loads, so an edit is never drawn with the old shader on a page left open. */
const PROGRAM = `lava-letter-${Math.random()}`;

const COMMON = `
  uniform sampler2D uCracks; uniform float uTime, uBurn, uFlare, uFlow, uCool;
  float hash1(float n){ return fract(sin(n * 91.17) * 43758.5453); }
  vec3 molten(float t){
    vec3 c = mix(vec3(0.1, 0.003, 0.0), vec3(0.75, 0.045, 0.002), smoothstep(0.05, 0.5, t));
    c = mix(c, vec3(1.0, 0.17, 0.008), smoothstep(0.45, 0.8, t));
    return mix(c, vec3(1.0, 0.56, 0.045), smoothstep(0.8, 1.25, t));
  }`;

/** The face pictures reach this far past a letter on every side. */
const PAST = 0.1;

/** `face` was drawn for this letter if `own`, and is otherwise the picture for the sides. `pour` is running lava, as in the headings. */
export interface LetterArt { face: THREE.Texture; side: THREE.Texture; pour: THREE.Texture; own: boolean }

/**
 * A letter cut from smooth stone, as in the headings, with lava showing in its breaks. Letters are 1 unit tall, `across` wide.
 * When it is hit its breaks flare up, and a few drops of lava land on its face, run down a little, cool and are gone. The rest stays stone.
 * The face pictures are grey, in two halves. The upper one is how the light falls on the stone. The lower one is how far
 * each point is from the lava in the breaks and at the foot (0.5 on its edge, brighter is in it).
 */
export function lavaLetter(lava: Lava, seed: number, { face, side, pour, own }: LetterArt, across: number, splats: Splat[]) {
  const melt = uniformsFor();
  const mat = new THREE.MeshStandardMaterial({ color: "#fff", roughness: 0.9, envMapIntensity: 0.35 });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, melt, {
      uTime: lava.uTime, uCracks: { value: crackTexture() }, uSeed: { value: seed },
      uFace: { value: face }, uSide: { value: side }, uPour: { value: pour }, uOwn: { value: own ? 1 : 0 }, uAcross: { value: across },
      uSplats: { value: Array.from({ length: SPLATS }, (_, i) => new THREE.Vector4(...(splats[i] ?? [0, 0, 0, 1e3]))) },
    });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vP; varying vec3 vN;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = position; vN = normal;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        ${COMMON}
        uniform float uSeed, uAcross, uOwn; uniform sampler2D uFace, uSide, uPour; uniform vec4 uSplats[${SPLATS}]; uniform float uSince; varying vec3 vP; varying vec3 vN;
        vec3 gStone, gLava; float gOut;
        /** One run of lava going down from a splat. */
        float runAt(vec2 d, float size, float id, float side, float age, float open){
          float n = hash1(id + side), len = size * (1.1 + 1.9 * n) * (1.0 - exp(-age * 1.7)) * open;
          float down = clamp(-d.y, 0.0, len);
          return length(vec2(d.x - side * size * (0.35 + 0.25 * n), d.y + down)) - size * (0.13 + 0.09 * down / (len + 0.001)) * open;
        }
        /** How far a point on the face is outside a splat (below 0 is in it). It bursts open, sends runs down, then shrinks away. */
        float splatAt(vec2 p, vec4 s, float grain){
          float age = max(uSince - s.w, 0.0), open = 1.0 - exp(-age * 20.0), id = s.x * 7.0 + s.y * 13.0;
          vec2 d = p - s.xy;
          float turn = atan(d.y, d.x + 0.0001), way = id * 2.4;
          // Roundish, with soft lobes, and two small drops thrown off it.
          float blot = length(d) - s.z * (0.84 + 0.09 * sin(turn * 3.0 + id) + 0.06 * sin(turn * 5.0 - id * 2.0)) * open;
          blot = min(blot, length(d - vec2(cos(way), abs(sin(way))) * s.z * 1.45 * open) - s.z * 0.2 * open);
          blot = min(blot, length(d - vec2(cos(way + 2.1), abs(sin(way + 2.1))) * s.z * 1.3 * open) - s.z * 0.13 * open);
          float runs = min(runAt(d, s.z, id, -1.0, age, open), runAt(d, s.z, id, 1.0, age, open));
          float k = s.z * 0.22, h = clamp(0.5 + 0.5 * (runs - blot) / k, 0.0, 1.0);
          float far = mix(runs, blot, h) - k * h * (1.0 - h);
          // By the end this is more than any splat is deep, so not a speck is left on the stone.
          return far + smoothstep(0.75, 1.8, age) * s.z * (1.2 + 0.7 * grain) + step(uSince, s.w) + step(90.0, uSince);
        }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        {
          float front = step(0.12, vN.z);
          vec2 wall = abs(vN.y) > abs(vN.x) ? vec2(vP.x + uSeed, vP.z + 0.6) : vec2(vP.z + uSeed, clamp(vP.y, 0.01, 0.99));
          vec2 at = vec2((vP.x + uAcross * 0.5 + ${PAST}) / (uAcross + ${PAST * 2}), (vP.y + ${PAST}) / ${1 + PAST * 2});
          vec2 plain = vec2(vP.x + uSeed, clamp(vP.y, 0.01, 0.99));
          vec2 a = mix(wall, mix(plain, at, uOwn), front);
          vec2 up = vec2(a.x, 0.5 + a.y * 0.5), down = vec2(a.x, a.y * 0.5);
          float light = mix(texture2D(uSide, up).r, texture2D(uFace, up).r, front), field = mix(texture2D(uSide, down).r, texture2D(uFace, down).r, front);
          if (front < 0.5 && abs(vN.y) > abs(vN.x)) field = vP.y < 0.12 ? 0.6 : 0.0; // tops and undersides
          float wave = texture2D(uCracks, vec2(vP.x * 0.5 + vP.z * 0.4 + uSeed, vP.y * 0.22 + uTime * 0.01)).r;
          // How far above the lava. It shows in the breaks and at the foot, and fills the breaks to the brim while they flare.
          float above = min((0.5 - field) * 0.16, (vP.y + 0.32 * (wave - 0.4) + 0.3) * 0.4) - 0.005 * min(uFlare, 1.0);
          gOut = smoothstep(0.004, -0.004, above) * min(1.0, uBurn * 1.5);
          vec2 run = vec2(vP.x * 0.42 + vP.z * 0.42 + uSeed * 0.3, vP.y * 0.8);
          vec3 lavaC = mix(texture2D(uPour, run + vec2(0.0, uTime * 0.018)).rgb, texture2D(uPour, run * 1.7 + vec2(0.31, uTime * 0.03)).rgb, 0.4);
          // The red-orange of the cracks in the table, and redder where it meets the stone. The sides stay deep red, or the shape of the letter is lost in the glare.
          gLava = mix(vec3(0.9, 0.075, 0.004), pow(lavaC, vec3(1.45)) * vec3(1.0, 0.5, 0.25), smoothstep(0.0, 0.016, -above)) * mix(vec3(0.34, 0.13, 0.10), vec3(1.0), front) * 1.19 * (1.0 + 0.4 * uFlare);
          float side = vN.y > 0.6 ? 0.72 : 0.17;
          vec3 stone = vec3(0.60, 0.545, 0.49) * pow(light, 1.3) * mix(side, 1.4, front);
          float near = exp(-max(above, 0.0) / (0.035 + 0.02 * uFlare)) * uBurn;
          gStone = stone * (1.0 - 0.4 * near) + vec3(0.95, 0.19, 0.015) * near * mix(0.16, 0.34, front);
          // Before anything has set it alight it is cold and dull.
          gStone *= mix(0.5, 1.0, min(1.0, uBurn));
          // Worked out for every point, in no branch: Windows takes far too long to build it otherwise.
          vec2 hits = vec2(splatAt(vP.xy, uSplats[0], wave), splatAt(vP.xy, uSplats[1], wave));
          float far = min(hits.x, hits.y);
          vec4 mine = mix(uSplats[1], uSplats[0], step(hits.x, hits.y));
          float on = smoothstep(0.004, -0.004, far) * front, cold = smoothstep(0.45, 1.5, uSince - mine.w);
          // It stands off the stone: lit along its upper edge, deep red round its rim.
          vec2 way = normalize(vP.xy - mine.xy + 0.0001);
          float rim = smoothstep(-0.028, -0.004, far), lit = rim * max(0.0, dot(way, vec2(-0.45, 0.89)));
          vec3 hotC = mix(pow(lavaC, vec3(1.45)) * vec3(1.05, 0.5, 0.24), vec3(0.72, 0.05, 0.003), rim * 0.8) * 1.25 + vec3(0.9, 0.36, 0.09) * lit * 0.55;
          vec3 crust = vec3(0.13, 0.028, 0.012) + vec3(0.6, 0.06, 0.004) * smoothstep(0.16, 0.05, wave);
          gStone *= 1.0 - 0.35 * smoothstep(0.03, 0.0, far) * front * (1.0 - cold); // the shade it casts on the stone
          gLava = mix(gLava, mix(hotC, crust, cold), on);
          gOut = max(gOut, on);
          diffuseColor.rgb = gStone * (1.0 - gOut) * 0.45;
        }`)
      .replace("#include <emissivemap_fragment>", `
        // Half of the stone's light is painted in, so it reads the same wherever the lamps are.
        totalEmissiveRadiance += gStone * (1.0 - gOut) * 0.55 + gLava * gOut;`);
  };
  mat.customProgramCacheKey = () => PROGRAM;
  return { mat, melt };
}

/** Lava spilled on the table at the foot of a word, and the light it throws. `size` is width by depth. */
export function lavaSpill(lava: Lava, width: number, depth: number) {
  const melt = uniformsFor();
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: true,
    uniforms: { ...melt, uTime: lava.uTime, uCracks: { value: crackTexture() }, uSize: { value: new THREE.Vector2(width, depth) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `${COMMON} varying vec2 vUv; uniform vec2 uSize;
      void main(){
        // z runs from the foot of the letters towards the viewer.
        float x = (vUv.x - 0.5) * uSize.x, z = (1.0 - vUv.y) * uSize.y - 0.12;
        float side = smoothstep(uSize.x * 0.5, uSize.x * 0.5 - 0.35, abs(x));
        float n = 0.5 + 0.3 * sin(x * 5.3 + 1.0) + 0.2 * sin(x * 11.7 + 2.4), m = texture2D(uCracks, vec2(x * 0.5, z * 0.5)).r;
        float reach = uFlow * side * (0.05 + 0.34 * n * n) + (m - 0.4) * 0.03;
        float pool = smoothstep(reach, reach - 0.035, z) * step(0.01, uFlow);
        float crust = smoothstep(0.1, 0.22, m) * uCool * 0.85;
        float t = 0.62 + 0.25 * smoothstep(0.1, 0.0, reach - z) + 0.3 * (1.0 - uCool) + 0.08 * sin(uTime * 1.3 + x * 3.0) + 0.3 * uFlare;
        vec3 lavaC = mix(molten(t), vec3(0.03, 0.02, 0.02), crust);
        float light = exp(-max(z - reach, 0.0) * 4.2) * side * smoothstep(uSize.y - 0.12, uSize.y * 0.4, z) * uBurn * (0.3 + 0.5 * uFlare);
        float a = max(pool, light);
        gl_FragColor = vec4(mix(vec3(1.0, 0.13, 0.008), lavaC, pool), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return { mat, melt };
}

/** Picks spots on the stone of a letter's face for drops to land on, never over its holes, and well apart. */
export function pickSplats(geo: THREE.BufferGeometry, seed: number, count: number): Splat[] {
  const r = seeded(seed * 53 + 7), pos = geo.attributes.position, index = geo.index, total = index ? index.count : pos.count;
  const [a, b, c, n] = Array.from({ length: 4 }, () => new THREE.Vector3());
  const faces: { p: [THREE.Vector3, THREE.Vector3, THREE.Vector3]; upTo: number }[] = [];
  let area = 0;
  for (let i = 0; i < total; i += 3) {
    [a, b, c].forEach((v, k) => v.fromBufferAttribute(pos, index ? index.getX(i + k) : i + k));
    n.subVectors(b, a).cross(c.clone().sub(a));
    if (n.z < 1e-6 || n.z < n.length() * 0.95) continue;
    area += n.z;
    faces.push({ p: [a.clone(), b.clone(), c.clone()], upTo: area });
  }
  const spots: Splat[] = [];
  for (let tries = 0; faces.length && spots.length < count && tries < 80; tries++) {
    const pick = r() * area, { p } = faces.find((f) => f.upTo >= pick)!;
    let u = r(), v = r();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const x = p[0].x + (p[1].x - p[0].x) * u + (p[2].x - p[0].x) * v, y = p[0].y + (p[1].y - p[0].y) * u + (p[2].y - p[0].y) * v;
    if (y < 0.36 || y > 0.9 || spots.some((s) => Math.hypot(s[0] - x, s[1] - y) < 0.3)) continue;
    // One good splat, and smaller ones after it.
    spots.push([x, y, (spots.length ? 0.055 : 0.095) + r() * 0.03, 0.44 + r() * 0.22]);
  }
  return spots;
}

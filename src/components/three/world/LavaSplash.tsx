import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { SPLASH, type Melt, type Splat } from "./lavaLetter";
import { seeded } from "./rock";

/** In letter heights per second, per second. */
const GRAVITY = 6.4;
/** The front of a letter, where the splats land. */
const FACE = 0.21;

/** One blob of lava. It leaves the foot at `wait` and is gone at `ends`, when it hits the letter, if it does. */
interface Blob { x: number; vx: number; vy: number; size: number; wait: number; ends: number }

/** How far the picture reaches past the letter on each side, and up. */
const ASIDE = 1.1, TALL = 1.7;

/**
 * Lava thrown up at the foot of one letter when Igno hits the table. It is one liquid: blobs that run together while they are close,
 * draw out as they fly, and part into round drops that fall back. Some land on the letter. Drawn on a flat sheet just in front of its face.
 */
const LavaSplash = ({ width, seed, side, melt, splats, pour, few }: { width: number; seed: number; /** Which side of Igno it is on, -1 to 1. It is thrown away from him. */ side: number; melt: Melt; splats: Splat[]; /** Running lava, as on the letters. */ pour: THREE.Texture; few: boolean }) => {
  // The same number for every letter, so they all share one shader.
  const N = few ? 20 : 34;
  const blobs = useMemo(() => {
    const r = seeded(seed), all: Blob[] = [];
    r();
    for (const [x, y, size, at] of splats) {
      // Thrown so that it comes down on its spot at just the right moment, with a drop or two in its wake.
      const from = x + (r() - 0.5) * 0.3 - side * 0.12, vy = (y + 0.5 * GRAVITY * at * at) / at;
      all.push({ x: from, vx: (x - from) / at, vy, size: size * 0.6, wait: 0, ends: at });
      all.push({ x: from, vx: (x - from) / at, vy: vy * 0.9, size: size * 0.38, wait: 0.03, ends: at });
    }
    // Tongues of three or four blobs, the first ones out the fastest, no two alike.
    while (all.length < N * 0.8) {
      const x = (r() - 0.5) * width, vx = (x / width) * 1.1 + side * (0.15 + r() * 0.6), vy = 1.8 + r() * r() * 2.2, size = 0.04 + r() * 0.035, wait = r() * 0.1, long = 3 + Math.round(r());
      for (let k = 0; k < long && all.length < N; k++) all.push({ x: x + (r() - 0.5) * 0.05, vx: vx * (1 - k * 0.12) + (r() - 0.5) * 0.12, vy: vy * (1 - k * (0.1 + r() * 0.08)), size: size * (0.7 + r() * 0.5), wait: wait + k * 0.02, ends: 9 });
    }
    // Fine drops flung further.
    while (all.length < N) all.push({ x: (r() - 0.5) * width, vx: (r() - 0.5) * 1.6 + side * 0.4, vy: 2.4 + r() * 1.3, size: 0.016 + r() * 0.014, wait: r() * 0.08, ends: 9 });
    return all;
  }, [seed, N, width, side, splats]);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(width + ASIDE * 2, TALL).translate(0, TALL / 2 - 0.05, FACE + 0.02);
    g.setDrawRange(0, 0);
    return g;
  }, [width]);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uBlobs: { value: new Float32Array(N * 3) }, uCold: { value: 0 }, uPour: { value: pour }, uSeed: { value: seed * 0.13 } },
    vertexShader: `varying vec2 vAt; void main(){ vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 vAt; uniform vec3 uBlobs[${N}]; uniform float uCold, uSeed; uniform sampler2D uPour;
      void main(){
        // Every blob adds to the field round it, so near ones flow into each other. The lava is where it passes 0.42.
        float field = 0.0; vec2 slope = vec2(0.0);
        for (int i = 0; i < ${N}; i++) {
          vec2 d = vAt - uBlobs[i].xy; float wide = max(4.0 * uBlobs[i].z * uBlobs[i].z, 0.00001), q = max(0.0, 1.0 - dot(d, d) / wide);
          field += q * q * q; slope += q * q * d / wide;
        }
        float a = smoothstep(-0.6, 0.6, (field - 0.42) / max(fwidth(field), 0.0001));
        if (a < 0.01) discard;
        // Round like a drop: it faces us in the middle and turns away at the rim.
        float up = sqrt(clamp((field - 0.42) / 0.5, 0.0, 1.0));
        vec3 n = vec3(slope / max(length(slope), 0.0001) * sqrt(1.0 - up * up), up);
        vec3 lavaC = texture2D(uPour, vAt * 0.9 + uSeed).rgb;
        vec3 c = mix(vec3(0.62, 0.035, 0.002), pow(lavaC, vec3(1.45)) * vec3(1.1, 0.46, 0.16), smoothstep(0.1, 0.85, up));
        c += vec3(0.9, 0.42, 0.08) * smoothstep(0.8, 1.0, dot(n, normalize(vec3(-0.35, 0.65, 0.68)))) * 0.45;
        c = mix(c, vec3(0.3, 0.025, 0.004), uCold * 0.6);
        gl_FragColor = vec4(c, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), [N, pour, seed]);

  useFrame(() => {
    const since = melt.splash * SPLASH, on = melt.splash < 1 && since < 1.6;
    // Nothing is drawn, or worked out, except during the splash itself.
    geo.setDrawRange(0, on ? Infinity : 0);
    if (!on) return;
    mat.uniforms.uCold.value = THREE.MathUtils.smoothstep(since, 0.6, 1.5);
    const at = mat.uniforms.uBlobs.value as Float32Array;
    blobs.forEach((b, i) => {
      const t = since - b.wait, y = b.vy * t - 0.5 * GRAVITY * t * t, gone = t <= 0 || t >= b.ends || y < -0.15;
      at[i * 3] = b.x + b.vx * t;
      at[i * 3 + 1] = y;
      // It swells as it leaves the ground, and thins a little on its way.
      at[i * 3 + 2] = gone ? 0 : b.size * Math.min(1, t * 12) * (1.15 - 0.35 * Math.min(1, t));
    });
  });
  return <mesh geometry={geo} material={mat} frustumCulled={false} raycast={() => null} />;
};

export default LavaSplash;

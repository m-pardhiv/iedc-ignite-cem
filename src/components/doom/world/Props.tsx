import { useMemo, useRef, type ReactNode } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { gsap } from "gsap";
import pourUrl from "@/assets/stone/pour.webp";
import { haloTexture } from "@/components/three/models";
import { boulder, crackTexture, lavaRock, seeded, type Lava } from "@/components/three/world/rock";
import { bronze, iron } from "./iron";
import { keep, pool } from "./land";
import { EYE } from "./mask";
import { pressable, useSpace } from "./space";

/* Shared, so that many things on the walls cost few materials. */
export const forge = (() => {
  let set: { dark: THREE.MeshStandardMaterial; iron: THREE.MeshStandardMaterial; bronze: THREE.MeshStandardMaterial; link: THREE.BufferGeometry } | undefined;
  return () => (set ??= { dark: iron("#3a4443", { metalness: 0.6, roughness: 0.55, bumpScale: 1.2 }), iron: iron("#7d8885", { metalness: 0.68, bumpScale: 1 }), bronze: bronze(), link: new THREE.TorusGeometry(0.085, 0.028, 8, 16).scale(0.72, 1.18, 1) });
})();
const none = () => null;

/** An iron chain hanging down from the origin. */
export const Chain = ({ length, size = 1 }: { length: number; size?: number }) => {
  const N = Math.ceil(length / (0.148 * size)), { link, dark } = forge();
  const ref = (m: THREE.InstancedMesh | null) => {
    if (!m) return;
    const o = new THREE.Object3D();
    for (let i = 0; i < N; i++) {
      o.position.y = -(i + 0.5) * 0.148 * size;
      o.rotation.y = i % 2 ? Math.PI / 2 : 0;
      o.scale.setScalar(size);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  };
  return <instancedMesh ref={ref} args={[link, dark, N]} raycast={none} />;
};

/** Something heavy that hangs, and swings when pushed. Its pivot is the origin. */
const Swing = ({ seed, push, children }: { seed: number; push: { v: number }; children: ReactNode }) => {
  const ref = useRef<THREE.Group>(null), { calm } = useSpace(), s = useMemo(() => ({ a: 0, v: 0, felt: 0 }), []);
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.04);
    if (s.felt !== push.v) { s.felt = push.v; s.v += (s.a > 0 ? -1 : 1) * 0.3; }
    s.v += (-s.a * 4.2 - s.v * 1.1) * dt;
    s.a += s.v * dt;
    ref.current!.rotation.z = s.a + (calm ? 0 : Math.sin(clock.elapsedTime * 0.5 + seed * 2) * 0.006);
  });
  return <group ref={ref}>{children}</group>;
};

/* ── Fire ──────────────────────────────────────────────────── */

let noise: THREE.DataTexture | undefined;
/** Soft tiling noise, for flames. */
const flicker = () => {
  if (noise) return noise;
  const N = 64, data = new Uint8Array(N * N * 4), r = seeded(311), grids = [4, 8, 16].map((n) => ({ n, v: Array.from({ length: n * n }, r) }));
  const read = ({ n, v }: { n: number; v: number[] }, x: number, y: number) => {
    const ix = Math.floor(x * n), iy = Math.floor(y * n), fx = THREE.MathUtils.smoothstep(x * n - ix, 0, 1), fy = THREE.MathUtils.smoothstep(y * n - iy, 0, 1), at = (i: number, j: number) => v[(j % n) * n + (i % n)];
    return (at(ix, iy) * (1 - fx) + at(ix + 1, iy) * fx) * (1 - fy) + (at(ix, iy + 1) * (1 - fx) + at(ix + 1, iy + 1) * fx) * fy;
  };
  for (let i = 0; i < N * N; i++) {
    const x = (i % N) / N, y = Math.floor(i / N) / N;
    data[i * 4] = 255 * (read(grids[0], x, y) * 0.5 + read(grids[1], x, y) * 0.32 + read(grids[2], x, y) * 0.18);
    data[i * 4 + 3] = 255;
  }
  noise = new THREE.DataTexture(data, N, N);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  noise.magFilter = noise.minFilter = THREE.LinearFilter;
  noise.needsUpdate = true;
  return noise;
};
let fires = 0;

/** A burning flame, drawn on a card that faces us. `witch.v` turns it green. */
export const Fire = ({ witch, high, size = 1 }: { witch: { v: number }; high: { v: number }; size?: number }) => {
  const halo = useRef<THREE.SpriteMaterial>(null), card = useRef<THREE.Mesh>(null), { calm } = useSpace();
  const kit = useMemo(() => ({ uniforms: { uTime: { value: 0 }, uWitch: { value: 0 }, uHigh: { value: 0 }, uSeed: { value: (fires += 0.37) }, uNoise: { value: flicker() } }, warm: new THREE.Color("#ff6a1c"), cold: new THREE.Color("#1a9a5c") }), []);
  useFrame(({ clock }) => {
    const t = calm ? 3 : clock.elapsedTime, { uniforms: u } = kit;
    u.uTime.value = t;
    u.uWitch.value = witch.v;
    u.uHigh.value = high.v;
    card.current!.scale.set(1.75 * size, (2 + high.v * 1.3) * size, 1);
    halo.current!.color.copy(kit.warm).lerp(kit.cold, witch.v);
    halo.current!.opacity = 0.42 + 0.07 * Math.sin(t * 9 + u.uSeed.value) + high.v * 0.35;
  });
  return (
    <>
      <mesh ref={card} position-z={0.12} renderOrder={2} raycast={none}>
        <planeGeometry args={[1, 1]} onUpdate={(g) => { if (!g.userData.up) { g.translate(0, 0.42, 0); g.userData.up = true; } }} />
        <shaderMaterial transparent depthWrite={false} uniforms={kit.uniforms} vertexShader={`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`}
          fragmentShader={`varying vec2 vUv; uniform float uTime; uniform float uWitch; uniform float uHigh; uniform float uSeed; uniform sampler2D uNoise;
            void main(){
              float y = vUv.y, x = (vUv.x - 0.5) * 2.0, t = uTime * 0.62 + uSeed * 7.0;
              float a = texture2D(uNoise, vec2(x * 0.24 + uSeed, y * 0.42 - t * 0.9)).r, b = texture2D(uNoise, vec2(x * 0.62 - uSeed, y * 0.95 - t * 1.7)).r;
              float n = a * 0.64 + b * 0.36;
              x += (a - 0.5) * 0.95 * y;
              // Wide at the bowl, drawn up into tongues that break off at the top.
              float wide = 0.74 * smoothstep(-0.12, 0.16, y) * pow(max(1.0 - y, 0.0), 0.62) + 0.01;
              float f = 1.0 - abs(x) / wide + (n - 0.52) * (1.1 + 3.4 * y) - y * 0.35;
              float alpha = smoothstep(0.0, 0.2, f) * smoothstep(0.0, 0.07, y) * smoothstep(1.0, 0.86, y);
              float h = clamp(f * 0.95 + (1.0 - y) * 0.22, 0.0, 1.0);
              vec3 warm = mix(mix(vec3(0.72, 0.06, 0.01), vec3(1.0, 0.26, 0.02), smoothstep(0.1, 0.45, h)), vec3(1.0, 0.68, 0.2), smoothstep(0.62, 1.1, h));
              vec3 cold = mix(mix(vec3(0.0, 0.16, 0.08), vec3(0.03, 0.5, 0.24), smoothstep(0.1, 0.45, h)), vec3(0.55, 1.0, 0.68), smoothstep(0.55, 1.0, h));
              gl_FragColor = vec4(mix(warm, cold, uWitch), alpha);
              #include <colorspace_fragment>
            }`} />
      </mesh>
      <sprite position={[0, 0.5 * size, 0.1]} scale={4.6 * size} raycast={none}><spriteMaterial ref={halo} map={haloTexture()} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite>
    </>
  );
};

/** A bowl of fire on an iron arm. Press it and the fire turns green, or back. */
export const Brazier = ({ side, green = false }: { side: 1 | -1; green?: boolean }) => {
  const { dark, iron: metal } = forge();
  const witch = useMemo(() => ({ v: green ? 1 : 0 }), [green]), high = useMemo(() => ({ v: 0 }), []);
  const bowl = useMemo(() => new THREE.LatheGeometry([[0.06, -0.5], [0.12, -0.44], [0.1, -0.34], [0.3, -0.26], [0.46, -0.1], [0.5, 0.06], [0.55, 0.09], [0.5, 0.11], [0.42, 0.02]].map(([x, y]) => new THREE.Vector2(x, y)), 28), []);
  const act = () => {
    gsap.to(witch, { v: witch.v > 0.5 ? 0 : 1, duration: 0.5 });
    gsap.timeline().to(high, { v: 1, duration: 0.14 }).to(high, { v: 0, duration: 0.9, ease: "power2.out" });
  };
  return (
    <group>
      <mesh visible={false} {...pressable(act)} position={[0, 0.2, 0]}><sphereGeometry args={[0.85, 8, 6]} /></mesh>
      <mesh geometry={bowl} material={metal} raycast={none} />
      {[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} material={dark} position={[Math.cos(i * 1.047) * 0.52, 0.2, Math.sin(i * 1.047) * 0.52]} rotation={[Math.sin(i * 1.047) * 0.2, 0, -Math.cos(i * 1.047) * 0.2]} raycast={none}><coneGeometry args={[0.05, 0.3, 5]} /></mesh>)}
      <mesh material={dark} position={[side * 0.85, -0.42, -0.35]} rotation={[0, side * 0.35, Math.PI / 2 - side * 0.12]} raycast={none}><cylinderGeometry args={[0.055, 0.075, 1.8, 8]} /></mesh>
      <group position={[0, 0.08, 0]}><Fire witch={witch} high={high} size={0.9} /></group>
    </group>
  );
};

/** A caged ember on a chain. Press it and it swings. */
export const Lantern = ({ seed, chain }: { seed: number; chain: number }) => {
  const { lava } = useSpace(), { dark, iron: metal } = forge(), push = useMemo(() => ({ v: 0 }), []);
  const [rock, hot] = useMemo(() => { const m = lavaRock(lava, { color: "#26140e", amount: 1, glow: 1.7 }); return [boulder(seed + 5, { crackScale: 0.42 }), m]; }, [lava, seed]);
  const ember = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => { ember.current!.rotation.y += dt * 0.5; });
  return (
    <Swing seed={seed} push={push}>
      <Chain length={chain} />
      <group position-y={-chain - 0.72}>
        <mesh visible={false} {...pressable(() => { push.v++; })}><sphereGeometry args={[0.8, 8, 6]} /></mesh>
        <mesh ref={ember} geometry={rock} material={hot} scale={0.3} raycast={none} />
        <sprite scale={2.3} raycast={none}><spriteMaterial map={haloTexture()} color="#ff7a2a" transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite>
        {[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} material={dark} rotation-y={(i * Math.PI) / 3} raycast={none}><torusGeometry args={[0.56, 0.028, 6, 24, Math.PI]} /></mesh>).slice(0, 6).map((bar, i) => <group key={i} rotation={[0, (i * Math.PI) / 3, 0]}><group rotation-z={-Math.PI / 2}>{bar}</group></group>)}
        <mesh material={metal} rotation-x={Math.PI / 2} raycast={none}><torusGeometry args={[0.57, 0.045, 8, 32]} /></mesh>
        <mesh material={metal} position-y={0.58} raycast={none}><coneGeometry args={[0.27, 0.26, 8]} /></mesh>
        <mesh material={metal} position-y={-0.6} rotation-x={Math.PI} raycast={none}><coneGeometry args={[0.13, 0.3, 8]} /></mesh>
      </group>
    </Swing>
  );
};

/** A bronze bell. Press it and rings of sound go out. */
export const Bell = ({ chain }: { chain: number }) => {
  const { bronze: gold, dark } = forge(), push = useMemo(() => ({ v: 0 }), []), waves = useMemo(() => [{ v: 1 }, { v: 1 }, { v: 1 }], []);
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const shape = useMemo(() => new THREE.LatheGeometry([[0.001, 0.62], [0.16, 0.61], [0.3, 0.52], [0.36, 0.34], [0.38, 0.05], [0.44, -0.24], [0.58, -0.46], [0.66, -0.52], [0.66, -0.58], [0.58, -0.58], [0.42, -0.3]].map(([x, y]) => new THREE.Vector2(x, y)), 40), []);
  const act = () => { push.v++; waves.forEach((w, i) => gsap.fromTo(w, { v: 0 }, { v: 1, duration: 1.5, delay: i * 0.22, ease: "power2.out" })); };
  useFrame(() => {
    waves.forEach((w, i) => {
      const m = rings.current[i]!;
      m.visible = w.v < 1 && w.v > 0;
      m.scale.setScalar(0.6 + w.v * 2.8);
      (m.material as THREE.MeshBasicMaterial).opacity = (1 - w.v) * 0.7;
    });
  });
  return (
    <Swing seed={4} push={push}>
      <Chain length={chain} />
      <group position-y={-chain - 0.72}>
        <mesh visible={false} {...pressable(act)}><sphereGeometry args={[0.85, 8, 6]} /></mesh>
        <mesh geometry={shape} material={gold} raycast={none} />
        {[0.42, -0.2].map((y, i) => <mesh key={y} material={dark} position-y={y} rotation-x={Math.PI / 2} raycast={none}><torusGeometry args={[i ? 0.45 : 0.36, 0.022, 8, 40]} /></mesh>)}
        <mesh material={dark} position-y={-0.62} raycast={none}><sphereGeometry args={[0.13, 14, 10]} /></mesh>
        {waves.map((_, i) => <mesh key={i} ref={(el) => (rings.current[i] = el)} visible={false} raycast={none}><torusGeometry args={[1, 0.012, 6, 64]} /><meshBasicMaterial color="#ffb347" transparent depthWrite={false} toneMapped={false} /></mesh>)}
      </group>
    </Swing>
  );
};

/* ── Clockwork ─────────────────────────────────────────────── */

function gear(teeth: number, radius: number) {
  const s = new THREE.Shape(), step = (Math.PI * 2) / teeth, deep = (radius * 5) / teeth / 1.6;
  for (let i = 0; i < teeth; i++) ([[0, -deep], [0.18, -deep], [0.28, deep * 0.4], [0.62, deep * 0.4], [0.72, -deep], [1, -deep]] as const).forEach(([k, d], j) => {
    const a = (i + k) * step, r = radius + d;
    if (i || j) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  });
  const spokes = teeth > 12 ? 6 : 4, a0 = radius * 0.3, a1 = radius * 0.74, gap = 0.15;
  for (let i = 0; i < spokes; i++) {
    const from = ((i + gap) / spokes) * Math.PI * 2, to = ((i + 1 - gap) / spokes) * Math.PI * 2, hole = new THREE.Path();
    hole.absarc(0, 0, a1, from, to, false);
    hole.absarc(0, 0, a0, to, from, true);
    s.holes.push(hole);
  }
  return new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 1, curveSegments: 10 }).translate(0, 0, -0.1);
}

/** Wheels in mesh that move on by one tooth every second, with the countdown between them. */
export const Clockwork = ({ side }: { side: 1 | -1 }) => {
  const { dark, iron: metal, bronze: gold } = forge(), { calm, inner, narrow } = useSpace();
  const wheels = useMemo(() => {
    const set = [
      { teeth: 20, r: 1.75, x: 1.5, y: 0.35, z: 0, mat: metal, way: 1, off: 0 },
      { teeth: 12, r: 1.05, x: -0.95, y: -1.02, z: 0.02, mat: gold, way: -1, off: 0.06 },
      { teeth: 14, r: 1.22, x: 0.05, y: 2.92, z: -0.05, mat: dark, way: -1, off: 0.1 },
      { teeth: 26, r: 2.3, x: 1.9, y: -3.6, z: -0.7, mat: dark, way: -1, off: 0.02 },
    ];
    return set.map((w) => ({ ...w, geo: gear(w.teeth, w.r) }));
  }, [dark, metal, gold]);
  const refs = useRef<(THREE.Mesh | null)[]>([]), push = useMemo(() => ({ v: 0 }), []);
  useFrame(() => {
    const now = Date.now() / 1000, whole = Math.floor(now), part = now - whole;
    // The tick: a quick step, then still.
    const k = Math.min(1, part / 0.32), tick = whole % 3600 + (calm ? 0 : 1 + (k - 1) ** 3) + push.v;
    wheels.forEach((w, i) => { refs.current[i]!.rotation.z = side * (w.way * (tick * Math.PI * 2) / w.teeth + w.off); });
  });
  return (
    <group scale={[side, 1, 1].map((v) => v * (narrow ? 0.5 : Math.min(1, (1 - inner) * 2.6 + 0.3))) as [number, number, number]}>
      <mesh visible={false} position={[1, 0, 0.3]} {...pressable(() => gsap.to(push, { v: "+=6", duration: 1.6, ease: "power2.out" }))}><circleGeometry args={[2.6, 12]} /></mesh>
      {wheels.map((w, i) => (
        <group key={i} position={[w.x, w.y, w.z]}>
          <mesh ref={(el) => (refs.current[i] = el)} geometry={w.geo} material={w.mat} raycast={none} />
          <mesh material={i === 1 ? dark : gold} rotation-x={Math.PI / 2} raycast={none}><cylinderGeometry args={[w.r * 0.14, w.r * 0.17, 0.42, 20]} /></mesh>
        </group>
      ))}
    </group>
  );
};

/* ── The watcher ───────────────────────────────────────────── */

/** A huge copy of his mask, sunk into the wall. Its eyes follow you. Press it and the furnace inside roars. */
export const Watcher = ({ side, geo, mat, furnace }: { side: 1 | -1; geo: THREE.BufferGeometry; mat: THREE.Material; furnace: { value: number } }) => {
  const eyes = useRef<(THREE.Mesh | null)[]>([]), body = useRef<THREE.Group>(null), { calm } = useSpace(), look = useMemo(() => new THREE.Vector2(), []), roar = useMemo(() => ({ v: 0 }), []);
  useFrame(({ pointer, clock }, dt) => {
    look.lerp(pointer, 1 - Math.exp(-dt * 4));
    furnace.value = 0.5 + (calm ? 0 : Math.sin(clock.elapsedTime * 1.7) * 0.18) + roar.v * 1.6;
    eyes.current.forEach((e, i) => e?.position.set((i ? 1 : -1) * EYE.x + look.x * 0.09, EYE.y - 0.01 + look.y * 0.035, 0.75));
    body.current!.rotation.set(-look.y * 0.02, side * -0.34 + look.x * 0.035, 0);
  });
  return (
    <group>
      <mesh visible={false} position={[0, 0.2, 0.6]} {...pressable(() => gsap.timeline().to(roar, { v: 1, duration: 0.15 }).to(roar, { v: 0, duration: 1.4, ease: "power2.out" }))}><sphereGeometry args={[1.7, 8, 6]} /></mesh>
      <group ref={body} scale={1.75}>
        <group position={[0, -0.85, -0.6]}>
          <mesh geometry={geo} material={mat} raycast={none} />
          <mesh position={[0, 0.98, 0.6]} raycast={none}><planeGeometry args={[1.7, 0.62]} /><meshBasicMaterial color="#080302" /></mesh>
          {[0, 1].map((i) => <mesh key={i} ref={(el) => (eyes.current[i] = el)} raycast={none}><circleGeometry args={[0.105, 24]} /><meshBasicMaterial color="#ff9a3a" toneMapped={false} /></mesh>)}
        </group>
      </group>
    </group>
  );
};

/* ── Crystals, chains, falls ───────────────────────────────── */

/** Black glass with a green heart. The one cold thing down here. */
export const Crystals = ({ side }: { side: 1 | -1 }) => {
  const glow = useMemo(() => ({ v: 0 }), []), { calm, lava } = useSpace();
  const [root, stone] = useMemo(() => [boulder(47, { crackScale: 0.3 }), lavaRock(lava, { color: "#273133", amount: 0.44, glow: 1.05 })], [lava]);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uGlow: { value: 0 } },
    vertexShader: `varying vec3 vView; varying float vUp; void main(){ vec4 v = modelViewMatrix * vec4(position, 1.0); vView = v.xyz; vUp = position.y; gl_Position = projectionMatrix * v; }`,
    // Facets catch the light one by one. The green sits deep in the glass, brightest where you look along a face.
    fragmentShader: `varying vec3 vView; varying float vUp; uniform float uGlow;
      void main(){
        vec3 n = normalize(cross(dFdx(vView), dFdy(vView)));
        float key = max(dot(n, normalize(vec3(-0.5, 0.75, 0.45))), 0.0), rim = pow(1.0 - abs(n.z), 1.6);
        vec3 c = mix(vec3(0.002, 0.012, 0.009), vec3(0.006, 0.075, 0.042), smoothstep(0.0, 1.3, vUp));
        c += vec3(0.012, 0.15, 0.075) * pow(key, 5.0) + vec3(0.006, 0.15, 0.065) * rim * (0.2 + 0.5 * vUp) * (0.6 + uGlow * 3.0);
        c += vec3(0.03, 0.4, 0.2) * uGlow * (0.3 + 0.4 * vUp);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  }), []);
  const shards = useMemo(() => {
    const r = seeded(83);
    return Array.from({ length: 9 }, (_, i) => ({ a: (i / 9 - 0.5) * 2.3 + (r() - 0.5) * 0.3, h: 0.8 + r() * 1.5 * (1 - Math.abs(i / 9 - 0.45)), w: 0.13 + r() * 0.15, z: r() * 0.7 }));
  }, []);
  const shape = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.62, 1, 1, 6, 1).translate(0, 0.5, 0), tip = new THREE.ConeGeometry(0.62, 0.42, 6, 1).translate(0, 1.21, 0);
    return [g, tip];
  }, []);
  useFrame(({ clock }) => { mat.uniforms.uGlow.value = (calm ? 0 : Math.sin(clock.elapsedTime * 1.4) * 0.08) + glow.v; });
  return (
    <group>
      <mesh visible={false} position={[0, 0.8, 0.4]} {...pressable(() => gsap.timeline().to(glow, { v: 1, duration: 0.12 }).to(glow, { v: 0, duration: 1.8, ease: "power2.out" }))}><sphereGeometry args={[1.3, 8, 6]} /></mesh>
      <mesh geometry={root} material={stone} position={[0, -0.5, 0.15]} scale={[1.35, 0.75, 1.1]} raycast={none} />
      {shards.map((s, i) => (
        <group key={i} position={[Math.sin(s.a) * 0.55, -0.2, s.z]} rotation={[0.12, i, -s.a * 0.62]} scale={[s.w, s.h, s.w]}>
          {shape.map((g, k) => <mesh key={k} geometry={g} material={mat} raycast={none} />)}
        </group>
      ))}
      <sprite position={[side * -0.1, 0.5, 0.5]} scale={3} raycast={none}><spriteMaterial map={haloTexture()} color="#1fae6a" transparent opacity={0.22} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite>
    </group>
  );
};

/** Lava running down a wall, from the origin. */
export const Lavafall = ({ length, width }: { length: number; width: number }) => {
  const { calm } = useSpace(), pour = useLoader(THREE.TextureLoader, pourUrl);
  const uniforms = useMemo(() => {
    pour.wrapS = pour.wrapT = THREE.MirroredRepeatWrapping;
    pour.colorSpace = THREE.SRGBColorSpace;
    return { uTime: { value: 0 }, uPour: { value: pour }, uSize: { value: new THREE.Vector2(width * 3, length) } };
  }, [pour, width, length]);
  useFrame(({ clock }) => { uniforms.uTime.value = calm ? 0 : clock.elapsedTime; });
  return (
    <mesh position-y={-length / 2} raycast={none}>
      <planeGeometry args={[width * 3, length]} />
      <shaderMaterial transparent depthWrite={false} uniforms={uniforms} vertexShader={`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`}
        fragmentShader={`varying vec2 vUv; uniform float uTime; uniform sampler2D uPour; uniform vec2 uSize;
          void main(){
            float down = (1.0 - vUv.y) * uSize.y, x = (vUv.x - 0.5) * 2.0;
            float bend = sin(down * 0.55 + 1.0) * 0.07 + sin(down * 1.7) * 0.03;
            float half_ = 0.27 + 0.05 * sin(down * 1.1 + 2.0) + 0.022 * sin(down * 4.3) + 0.012 * sin(down * 9.0);
            float off = abs(x - bend) - half_;
            float body = smoothstep(0.02, -0.02, off), glow = exp(-max(off, 0.0) * 6.5) * 0.36;
            // Streaks run down it. Where it has cooled there are dark flakes of crust.
            float a = texture2D(uPour, vec2(x * 0.55, down * 0.07 - uTime * 0.11)).g, b = texture2D(uPour, vec2(x * 1.1 + 0.3, down * 0.12 - uTime * 0.19)).g;
            float heat = clamp((a * 0.55 + b * 0.45 - 0.22) * 1.55 + smoothstep(0.0, -half_, off) * 0.3 - 0.12, 0.0, 1.0);
            vec3 c = mix(vec3(0.16, 0.012, 0.003), vec3(0.78, 0.12, 0.006), smoothstep(0.02, 0.34, heat));
            c = mix(c, vec3(1.0, 0.3, 0.025), smoothstep(0.32, 0.66, heat));
            c = mix(c, vec3(1.0, 0.66, 0.2), smoothstep(0.7, 1.0, heat));
            float ends = smoothstep(0.0, 1.0, down) * smoothstep(0.0, 2.0, uSize.y - down), alpha = max(body, glow) * ends;
            gl_FragColor = vec4(mix(vec3(0.85, 0.11, 0.008), c, body), alpha * smoothstep(1.0, 0.75, abs(x)));
            #include <colorspace_fragment>
          }`} />
    </mesh>
  );
};

/** The lake everything runs into. */
export const Lake = ({ lava }: { lava: Lava }) => {
  const { edge, calm } = useSpace(), pour = useLoader(THREE.TextureLoader, pourUrl);
  const uniforms = useMemo(() => {
    pour.wrapS = pour.wrapT = THREE.MirroredRepeatWrapping;
    pour.colorSpace = THREE.SRGBColorSpace;
    return { uTime: lava.uTime, uPour: { value: pour }, uCracks: { value: crackTexture() } };
  }, [pour, lava]);
  const w = edge(-17) * 2.4, shape = useMemo(() => keep("pool", () => pool(edge), edge(0)), [edge]);
  return (
    <group>
      <mesh geometry={shape} raycast={none}>
        <shaderMaterial transparent side={THREE.DoubleSide} uniforms={uniforms} vertexShader={`attribute float aRun; varying vec3 vAt; varying float vDown; void main(){ vAt = vec3(position.x, aRun, position.z); vDown = -position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`}
          fragmentShader={`varying vec3 vAt; varying float vDown; uniform float uTime; uniform sampler2D uPour; uniform sampler2D uCracks;
            void main(){
              float t = uTime * ${calm ? "0.0" : "1.0"}; vec2 p = vAt.xy * 0.062, q = mat2(0.82, 0.57, -0.57, 0.82) * p + 0.31;
              vec2 drift = texture2D(uPour, q * 0.6 + t * 0.004).rg * 0.22;
              // Plates of cooled crust drift on it, with fire in the gaps between them.
              vec3 big = texture2D(uCracks, p + drift + vec2(t * 0.006, t * 0.003)).rgb, small_ = texture2D(uCracks, p * 2.3 - drift + vec2(t * 0.009, 0.0)).rgb;
              float flow = texture2D(uPour, q * 1.7 + drift + vec2(0.0, t * 0.02)).g;
              float plate = smoothstep(0.05, 0.3, big.r) * (0.35 + 0.65 * smoothstep(0.04, 0.2, small_.r)) * smoothstep(0.2, 0.55, big.g + (0.5 - flow) * 0.5);
              float heat = clamp((1.0 - plate) * (0.55 + flow * 0.6), 0.0, 1.0);
              // Over the lip it cools on its way down: more crust, and only the seams still burn.
              float cool = smoothstep(-0.15, 0.95, vDown), seam = 1.0 - smoothstep(0.02, 0.16, min(big.r, small_.r * 0.8));
              heat = mix(heat, seam * (0.45 + flow * 0.5), smoothstep(0.1, 0.75, cool)) * (1.0 - cool * 0.45);
              vec3 c = mix(vec3(0.03, 0.007, 0.005), vec3(0.62, 0.075, 0.006), smoothstep(0.05, 0.42, heat));
              c = mix(c, vec3(1.0, 0.3, 0.025), smoothstep(0.4, 0.78, heat));
              c = mix(c, vec3(1.0, 0.68, 0.22), smoothstep(0.82, 1.0, heat));
              float far = 1.0 - smoothstep(-19.0, -5.0, vAt.z);
              c = mix(c, vec3(0.8, 0.17, 0.02), far * 0.85);
              // The same dark red as the top of the footer, so that one runs into the other.
              c = mix(c, vec3(0.07, 0.009, 0.003) + c * 0.3, cool);
              gl_FragColor = vec4(c, 1.0 - 0.75 * smoothstep(0.75, 1.0, far));
              #include <colorspace_fragment>
            }`} />
      </mesh>
      <sprite position={[0, 0.6, -13]} scale={[w * 1.2, 11, 1]} raycast={none}><spriteMaterial map={haloTexture()} color="#ff5a1a" transparent opacity={0.6} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} /></sprite>
    </group>
  );
};

/* ── Throne ────────────────────────────────────────────────── */

/** Slabs of split rock on a floating island, highest behind his head. The seat's edge is at the origin. */
export const Throne = ({ lava }: { lava: Lava }) => {
  const mat = useMemo(() => lavaRock(lava, { color: "#2c3838", amount: 0.55, glow: 1.05 }), [lava]);
  const [slab, block, isle] = useMemo(() => [boulder(53, { crackScale: 0.3 }), boulder(61, { top: 0.5, crackScale: 0.22 }), boulder(29, { top: 0.3, crackScale: 0.3 })], []);
  // Each stands in the island, so none of them floats.
  const slabs: [x: number, foot: number, z: number, w: number, h: number, tilt: number][] = [
    [0, -1.3, -1.35, 1.25, 6.3, 0], [-1.2, -1.3, -1.3, 0.95, 5.2, 0.12], [1.2, -1.3, -1.3, 0.95, 5.2, -0.12], [-2, -1.4, -1.15, 0.8, 3.9, 0.22], [2, -1.4, -1.15, 0.8, 3.9, -0.22],
    [-2.65, -1.4, -0.9, 0.62, 2.5, 0.32], [2.65, -1.4, -0.9, 0.62, 2.5, -0.32],
  ];
  const { dark, bronze: gold } = forge();
  return (
    <group>
      {slabs.map(([x, y, z, w, h, tilt], i) => <group key={i} position={[x, y, z]} rotation-z={tilt}><mesh geometry={slab} material={mat} position-y={h * 0.4} rotation-y={i * 0.9} scale={[w, h * 0.55, 0.62]} raycast={none} /></group>)}
      <mesh geometry={block} material={mat} position={[0, -0.62, -0.1]} scale={[1.75, 1.8, 1.4]} raycast={none} />
      {/* The island: flat on top, split and tapering underneath. */}
      <mesh geometry={isle} material={mat} position={[0, -1.6, -0.3]} scale={[4.3, 1.9, 2.4]} raycast={none} />
      <mesh geometry={isle} material={mat} position={[-0.4, -2, -0.5]} rotation-y={2.2} scale={[2.9, 1.65, 1.9]} raycast={none} />
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 1.5, 0.42, 0]}>
          <mesh geometry={block} material={mat} position-y={-0.95} scale={[0.55, 1.9, 1.1]} raycast={none} />
          <mesh material={dark} position={[0, 0.03, 0.35]} raycast={none}><boxGeometry args={[0.52, 0.16, 0.8]} /></mesh>
          <mesh material={gold} position={[0, 0.05, 0.78]} raycast={none}><sphereGeometry args={[0.13, 16, 12]} /></mesh>
        </group>
      ))}
    </group>
  );
};

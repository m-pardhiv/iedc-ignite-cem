import { useEffect, useMemo, useRef, type MutableRefObject, type ReactNode } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { gsap } from "gsap";
import { flight, type DockName } from "@/lib/flight";
import { Bulb, Gears, Rings, Steps } from "./models";
import { Glow, StageCanvas, usePointer } from "./stage";
import { LooseRock } from "./world/World";
import { boulder, createLava, lavaRock, seeded, type Lava } from "./world/rock";
import { Halo, isle, Planet, Ribbon } from "./world/isle";

interface Props {
  trip: MutableRefObject<{ p: number }>;
  stop: number;
  pillar: number;
  wide: boolean;
  /** Labels to keep under things: three pillars, then four programs. */
  tags: MutableRefObject<(HTMLElement | null)[]>;
  onPillar: (i: number) => void;
  onProgram: (i: number) => void;
}

type V3 = [number, number, number];
const START: V3 = [-36, -15, 0];
/** The four islands climb to the right on a wide screen, and zigzag upwards on a tall one. */
const ISLANDS: Record<"wide" | "tall", V3[]> = {
  wide: [[-8.6, -3.5, 1], [-1.9, -1.3, -2.5], [4.9, 1.9, -0.5], [11, 4.4, -3.5]],
  tall: [[-2.3, -6.6, 0], [2.4, -2.6, -1], [-2.3, 1.4, 0], [2.4, 5.4, -1]],
};
const PILLARS = [-3.1, 0, 3.1];
const FOV = 30, HALF = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const smooth = THREE.MathUtils.smoothstep, mix = THREE.MathUtils.lerp;

/** Lit stand. The ring under it burns when it is the chosen one. */
const Pad = ({ radius, lit, children }: { radius: number; lit: boolean; children?: ReactNode }) => {
  const ring = useRef<THREE.MeshBasicMaterial>(null), glow = useRef<THREE.Group>(null);
  const tone = useMemo(() => ({ off: new THREE.Color("#2B7485"), on: new THREE.Color("#FF9445") }), []);
  useFrame((_, dt) => {
    const k = 1 - Math.exp(-dt * 6);
    ring.current!.color.lerp(lit ? tone.on : tone.off, k);
    glow.current!.scale.setScalar(mix(glow.current!.scale.x, lit ? 1 : 0.001, k));
  });
  return (
    <>
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow><cylinderGeometry args={[radius, radius * 1.06, 0.24, 64]} /><meshPhysicalMaterial color="#1A5F70" roughness={0.42} clearcoat={0.5} /></mesh>
      <mesh position={[0, 0.06, 0]} rotation-x={Math.PI / 2}><torusGeometry args={[radius * 1.13, 0.032, 10, 90]} /><meshBasicMaterial ref={ring} toneMapped={false} /></mesh>
      <group ref={glow} position={[0, 0.1, radius * 0.9]}><Halo scale={[radius * 3.6, 1, 1]} opacity={0.55} /></group>
      {children}
    </>
  );
};

/** Launch tower beside the incubation pad. */
const Tower = () => (
  <group position={[-1.2, 0.2, -0.35]}>
    {[[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].map(([x, z]) => <mesh key={`${x}${z}`} position={[x, 1.35, z]} castShadow><boxGeometry args={[0.055, 2.7, 0.055]} /><meshStandardMaterial color="#2E8093" roughness={0.4} metalness={0.3} /></mesh>)}
    {[0.3, 0.85, 1.4, 1.95, 2.5].map((y, i) => (
      <group key={y} position={[0, y, 0]}>
        <mesh castShadow><boxGeometry args={[0.5, 0.05, 0.5]} /><meshStandardMaterial color="#1D5A69" roughness={0.5} /></mesh>
        <mesh position={[0, 0.27, 0.2]} rotation-z={i % 2 ? 0.86 : -0.86}><boxGeometry args={[0.6, 0.03, 0.03]} /><meshStandardMaterial color="#2E8093" /></mesh>
      </group>
    ))}
    {[1.02, 1.95].map((y) => <mesh key={y} position={[0.4, y, 0]}><boxGeometry args={[0.42, 0.07, 0.16]} /><meshStandardMaterial color="#FFB347" roughness={0.4} emissive="#FF7A2F" emissiveIntensity={0.35} /></mesh>)}
    <mesh position={[0, 2.82, 0]}><sphereGeometry args={[0.085, 16, 12]} /><meshBasicMaterial color="#FF7A2F" toneMapped={false} /></mesh>
    <Halo position={[0, 2.82, 0.1]} scale={0.95} opacity={0.8} />
  </group>
);

/** Small stones all along the way. */
const Stones = ({ geo, mat, wide }: { geo: THREE.BufferGeometry; mat: THREE.Material; wide: boolean }) => {
  const ref = useRef<THREE.InstancedMesh>(null), N = 90;
  const list = useMemo(() => {
    const r = seeded(wide ? 19 : 23);
    return Array.from({ length: N }, () => {
      const along = r(), off = (r() < 0.5 ? -1 : 1) * (4 + r() * 13);
      return { x: mix(START[0] - 6, 22, along) + off * 0.35, y: mix(START[1] - 4, 11, along) + off, z: -5 - r() * 22, s: 0.09 + r() ** 2 * 0.5, a: r() * 6.28, w: 0.1 + r() * 0.25 };
    });
  }, [wide]);
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    list.forEach((s, i) => {
      o.position.set(s.x, s.y + Math.sin(t * 0.4 + s.a) * 0.3, s.z);
      o.rotation.set(s.a + t * s.w, s.a * 2 + t * s.w * 0.7, 0);
      o.scale.setScalar(s.s);
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[geo, mat, N]} frustumCulled={false} raycast={() => null} />;
};

/** One shape floating over its stand. */
const Hover = ({ index, kick, y = 1.75, children }: { index: number; kick?: { y: number; turn: number }; y?: number; children: ReactNode }) => {
  const ref = useRef<THREE.Group>(null), pointer = usePointer();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + index * 1.7;
    ref.current!.position.y = y + Math.sin(t * 0.9) * 0.07 + (kick?.y ?? 0);
    ref.current!.rotation.y = Math.sin(t * 0.5) * 0.2 + pointer.current.x * 0.35 + (kick?.turn ?? 0);
  });
  return <group ref={ref}>{children}</group>;
};

const grab = {
  onPointerOver: () => { document.body.dataset.cursor = "grab"; },
  onPointerOut: () => { delete document.body.dataset.cursor; },
};

const World = ({ trip, stop, pillar, wide, tags, onPillar, onProgram }: Props) => {
  const { camera, size, gl, scene } = useThree();
  const world = useRef<THREE.Group>(null), sky = useRef<THREE.Group>(null);
  const pointer = usePointer(), drift = useMemo(() => new THREE.Vector2(), []);
  const at = ISLANDS[wide ? "wide" : "tall"];
  const aspect = size.width / size.height;

  const lavas = useMemo<Lava[]>(() => Array.from({ length: 5 }, () => { const l = createLava(); l.uFront.value = 1e3; l.uHeat.value = 0.12; return l; }), []);
  const land = useMemo(() => lavas.map((l) => lavaRock(l, { color: "#17414E", amount: 0.6, glow: 1.2 })), [lavas]);
  const stone = useMemo(() => lavaRock(lavas[0], { color: "#15404D", amount: 0.4 }), [lavas]);
  const shapes = useMemo(() => [12, 41, 27, 58, 73].map((s) => isle(s)), []);
  const rocks = useMemo(() => [11, 23, 37].map((s) => boulder(s, { crackScale: 0.17 })), []);
  const jolt = useMemo(() => ({ v: 0 }), []), lit = useMemo(() => ({ v: 0 }), []);
  const power = useMemo(() => ({ v: 0 }), []), apart = useMemo(() => ({ v: 0 }), []), rings = useMemo(() => ({ y: 0, turn: 0 }), []), bulb = useMemo(() => ({ y: 0, turn: 0 }), []);
  const wave = useMemo(() => ({ v: 0 }), []), join = useMemo(() => ({ v: 0 }), []), spin = useMemo(() => ({ v: 0 }), []);

  useEffect(() => () => { delete document.body.dataset.cursor; }, []);

  // The chosen pillar does its trick. The rocket's hop is flown by RocketFlight.
  useEffect(() => {
    gsap.to(power, { v: pillar === 0 ? 1 : 0, duration: pillar === 0 ? 0.9 : 0.5, ease: pillar === 0 ? "bounce.out" : "power2.out", delay: pillar === 0 ? 0.3 : 0, overwrite: true });
    if (pillar === 0) gsap.timeline().to(bulb, { y: 0.28, duration: 0.3, ease: "power2.out" }).to(bulb, { y: 0, duration: 0.7, ease: "power2.inOut" });
    if (pillar === 2)
      gsap.timeline()
        .to(apart, { v: 1, duration: 0.45, ease: "power3.out" })
        .to(rings, { turn: Math.PI * 2, duration: 1.3, ease: "power2.inOut" }, 0)
        .to(apart, { v: 0, duration: 0.7, ease: "back.out(1.6)" }, 0.6)
        .set(rings, { turn: 0 });
  }, [pillar, power, bulb, apart, rings]);

  // Each island comes to life as you reach it.
  useEffect(() => {
    lavas.forEach((l, i) => gsap.to(l.uHeat, { value: (i === 0 ? stop === 0 : stop === i + 1) ? 1.05 : stop === 1 ? 0.6 : 0.16, duration: 0.9, ease: "power2.out", overwrite: true }));
    const beat = { duration: 0.6, ease: "power2.out", yoyo: true, repeat: 1, repeatDelay: 0.3, delay: 0.25, overwrite: true } as const;
    if (stop === 3) gsap.fromTo(wave, { v: 0 }, { v: 1.4, ...beat });
    if (stop === 4) gsap.fromTo(join, { v: 0 }, { v: 1, ...beat });
    if (stop === 5) gsap.to(spin, { v: "+=5", duration: 2.2, ease: "power2.inOut", overwrite: true });
    if (stop > 1) jolt.v++;
  }, [stop, lavas, wave, join, spin, jolt]);

  /** Where the view is centred at each stop, and from how far. */
  const stops = useMemo(() => {
    const far = (width: number, height: number) => Math.max(width / (2 * HALF * aspect), height / (2 * HALF));
    const list: { x: number; y: number; z: number; d: number }[] = [];
    const add = (p: V3, d: number, sx: number, sy: number) => {
      // sx and sy: where on the screen that point should be, from the centre, as a share of the view.
      const h = 2 * HALF * d;
      list.push({ x: p[0] - sx * h * aspect, y: p[1] - sy * h, z: p[2], d });
    };
    const s = START;
    if (wide) {
      add([s[0], s[1] + 1.1, 0], far(20, 9.6), 0.205, 0);
      add([1.2, 0.9, -1], far(27, 17.4), 0, 0.03);
      at.forEach((p, i) => add([p[0], p[1] + 0.95, p[2]], far(10.6, 6.5), i % 2 ? -0.235 : 0.235, 0));
    } else {
      add([s[0], s[1] + 0.6, 0], far(9.6, 15), 0, 0.235);
      add([0, -0.4, -0.5], far(9.4, 36.5), 0, 0.205);
      at.forEach((p) => add([p[0], p[1] + 0.9, p[2]], far(6.4, 13), 0, 0.23));
    }
    return list;
  }, [wide, at, aspect]);

  const v = useMemo(() => new THREE.Vector3(), []), n = useMemo(() => new THREE.Vector3(), []);
  /** Pixels on this canvas, and how many pixels one unit is there. */
  const project = (p: V3, out: { x: number; y: number; unit: number }) => {
    v.set(...p).add(world.current!.position);
    n.copy(v).applyMatrix4(camera.matrixWorldInverse);
    out.unit = size.height / (2 * HALF * -n.z);
    v.project(camera);
    out.x = (v.x * 0.5 + 0.5) * size.width;
    out.y = (0.5 - v.y * 0.5) * size.height;
    return out;
  };
  const p2 = useMemo(() => ({ x: 0, y: 0, unit: 1 }), []);
  const dock = (name: DockName, p: V3, scale: number) => {
    project(p, p2);
    const d = (flight.docks[name] ??= { el: gl.domElement, x: 0, y: 0, size: 1 });
    Object.assign(d, { el: gl.domElement, x: p2.x, y: p2.y, size: p2.unit * scale });
  };
  useEffect(() => () => { for (const k of ["pad", "i1", "i2", "i3", "i4"] as const) delete flight.docks[k]; }, []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05), p = trip.current.p;
    drift.lerp(pointer.current, 1 - Math.exp(-dt * 3));
    const i = Math.min(4, Math.floor(p)), a = stops[i], b = stops[i + 1];
    const k = smooth(p - i, 0.16, 0.84), out = Math.sin(k * Math.PI);
    const d = mix(a.d, b.d, k) + (i > 1 ? out * 3.2 : 0);
    world.current!.position.set(-mix(a.x, b.x, k), -mix(a.y, b.y, k), -mix(a.z, b.z, k));
    camera.position.set(drift.x * d * 0.035, d * 0.13 + drift.y * d * 0.018, d);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    // The sky moves far less than the islands do.
    sky.current!.position.set(world.current!.position.x * 0.22, world.current!.position.y * 0.22, 0);
    const fog = scene.fog as THREE.Fog;
    [fog.near, fog.far] = [d + 2, d + 52];
    lavas.forEach((l) => { l.uTime.value = clock.elapsedTime; });
    // The trail burns its way along just behind the rocket.
    lit.v = p < 1 ? p * 0.24 : Math.min(1, 0.24 + ((p - 1) / 4) * 0.72 + 0.03);

    const t = clock.elapsedTime;
    dock("pad", [START[0], START[1] + 0.24, 0.35], 0.92);
    dock("i1", [at[0][0] + 0.15, at[0][1] + 0.24 + Math.sin(t * 0.5) * 0.09, at[0][2] + 0.25], 0.86);
    at.slice(1).forEach((q, j) => dock((["i2", "i3", "i4"] as const)[j], q, 0.62));

    const tag = (n: number, q: V3) => {
      const el = tags.current[n];
      if (!el) return;
      project(q, p2);
      const half = el.offsetWidth / 2 + 8;
      el.style.transform = `translate(${Math.min(size.width - half, Math.max(half, p2.x)).toFixed(1)}px, ${p2.y.toFixed(1)}px) translateX(-50%)`;
    };
    if (p < 0.8) PILLARS.forEach((x, j) => tag(j, [START[0] + x, START[1] - 0.45, 2.1]));
    if (p > 0.3 && p < 1.8) at.forEach((q, j) => tag(j + 3, [q[0], q[1] - 0.75, q[2] + 1.6]));
  });

  const trail = useMemo<V3[]>(() => {
    const [a, b, c, d] = at;
    // On a tall screen it winds round behind each island on its way up to the next.
    if (!wide) return [
      [START[0], START[1] + 0.3, -0.4], [START[0] + 1.5, START[1] + 6, -2], [mix(START[0], a[0], 0.55), mix(START[1], a[1], 0.4), -3],
      [a[0] - 3.4, a[1] - 1, a[2] - 1], [a[0] - 0.4, a[1] - 0.35, a[2] + 2.1], [a[0] + 2.7, a[1] + 0.6, a[2]],
      [b[0] - 1.9, b[1] - 0.8, b[2] + 1.9], [b[0] + 1.4, b[1] - 0.4, b[2] + 2], [b[0] + 2.7, b[1] + 1, b[2] - 1.2], [b[0] - 0.4, b[1] + 2.7, b[2] - 2.6],
      [c[0] + 1.9, c[1] - 0.7, c[2] + 1.9], [c[0] - 1.4, c[1] - 0.4, c[2] + 2], [c[0] - 2.7, c[1] + 1, c[2] - 1.2], [c[0] + 0.4, c[1] + 2.7, c[2] - 2.6],
      [d[0] - 1.9, d[1] - 0.7, d[2] + 1.9], [d[0] + 1.4, d[1] - 0.4, d[2] + 2], [d[0] + 2.7, d[1] + 2, d[2] - 1.2], [d[0], d[1] + 12, d[2] - 4],
    ];
    return [
      [START[0], START[1] + 0.3, -0.4], [START[0] + 1.5, START[1] + 6, -2], [mix(START[0], a[0], 0.55), mix(START[1], a[1], 0.4), -3],
      [a[0] - 3.4, a[1] - 1, a[2] - 1], [a[0] - 0.4, a[1] - 0.25, a[2] + 2], [a[0] + 2.6, a[1] + 0.8, a[2]],
      [b[0] - 1.8, b[1] - 0.6, b[2] + 1.8], [b[0] + 1.4, b[1] - 0.2, b[2] + 1.9], [mix(b[0], c[0], 0.5), mix(b[1], c[1], 0.6), b[2] - 1],
      [c[0] - 1.7, c[1] - 0.6, c[2] + 1.8], [c[0] + 1.6, c[1] - 0.1, c[2] + 1.7], [mix(c[0], d[0], 0.5), mix(c[1], d[1], 0.7), c[2] - 2],
      [d[0] - 1.6, d[1] - 0.5, d[2] + 1.8], [d[0] + 1.8, d[1], d[2] + 1.5], [d[0] + 5, d[1] + 5, d[2] - 2], [d[0] + 3, d[1] + 13, d[2] - 4],
    ];
  }, [at, wide]);

  return (
    <>
      <group ref={sky}>
        <Glow />
        <Planet position={wide ? [15, 5.4, -30] : [6.5, 9.5, -34]} radius={wide ? 7 : 5} calm={false} />
      </group>
      <group ref={world}>
        <Stones geo={rocks[0]} mat={stone} wide={wide} />
        <Ribbon points={trail} lit={lit} speed={0.03} width={0.032} calm={false} />

        {/* The launch island */}
        <group position={START}>
          <mesh geometry={shapes[0]} material={land[0]} scale={[5.7, 2.7, 2.7]} position={[0, -0.02, 0]} receiveShadow castShadow raycast={() => null} />
          {[<Hover key="b" index={0} kick={bulb}><Bulb power={power} /></Hover>, null, <Hover key="r" index={2} kick={rings}><Rings apart={apart} /></Hover>].map((shape, i) => (
            <group key={i} position={[PILLARS[i], 0, i === 1 ? 0.35 : 0]} scale={0.92} {...grab} onPointerDown={(e) => { e.stopPropagation(); onPillar(i); }}>
              <Pad radius={1.12} lit={pillar === i}>{shape}</Pad>
              {!shape && <mesh position={[0, 1.4, 0]}><cylinderGeometry args={[0.8, 0.8, 2.4, 12]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>}
            </group>
          ))}
          <LooseRock at={[5.9, 3.1, -1]} size={0.55} seed={9} geo={rocks[0]} mat={stone} jolt={jolt} calm={false} />
          <LooseRock at={[-5.6, 2.9, -2]} size={0.42} seed={4} geo={rocks[1]} mat={stone} jolt={jolt} calm={false} />
        </group>

        {/* One island per program */}
        {at.map((q, i) => (
          <group key={i} position={q} {...grab} onClick={(e) => { e.stopPropagation(); onProgram(i); }}>
            <mesh geometry={shapes[i + 1]} material={land[i + 1]} scale={[2.6, 1.9, 2.1]} position={[0, -0.02, 0]} receiveShadow castShadow />
            <group scale={0.86} position={[i ? 0 : 0.15, 0, i ? 0 : 0.25]}>
              <Pad radius={1.05} lit={stop === i + 2 || stop === 1}>
                {i === 0 && <Tower />}
                {i === 1 && <Hover index={1} y={1.42}><group scale={0.94}><Steps wave={wave} /></group></Hover>}
                {i === 2 && <Hover index={2} y={1.62}><group scale={0.9}><Rings apart={join} /></group></Hover>}
                {i === 3 && <Hover index={3} y={1.62}><Gears spin={spin} /></Hover>}
              </Pad>
            </group>
            <LooseRock at={[i % 2 ? 3.1 : -3, 2.5 - (i % 3) * 0.5, -1.4]} size={0.4 + (i % 3) * 0.09} seed={i * 4 + 3} geo={rocks[i % 3]} mat={stone} jolt={jolt} calm={false} />
            <LooseRock at={[i % 2 ? -2.7 : 3, -1.3, 0.6]} size={0.27} seed={i * 5 + 2} geo={rocks[(i + 1) % 3]} mat={stone} jolt={jolt} calm={false} />
          </group>
        ))}
      </group>
    </>
  );
};

/** Launch island, then four program islands strung on one trail of light. Scrolling flies the view along it. */
const JourneyScene = ({ active, ...props }: Props & { active: boolean }) => (
  <StageCanvas active={active}>
    <fog attach="fog" args={["#0A3642", 20, 70]} />
    <World {...props} />
  </StageCanvas>
);

export default JourneyScene;

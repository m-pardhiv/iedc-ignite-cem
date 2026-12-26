import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject, type RefObject } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Cracks, Rubble } from "@/components/three/impact";
import { IGNO_MODEL, IgnoLoader } from "@/components/three/ignoModel";
import Studio from "@/components/three/Studio";
import { boulder, createLava, lavaRock, seeded } from "@/components/three/world/rock";
import { gate } from "../gate";
import { backdrop, cliff, CRUST, crust } from "./land";
import { Lord, type LordHandle } from "./Lord";
import { maskGeometry, maskMaterial } from "./mask";
import { Bell, Brazier, Chain, Clockwork, Crystals, Lake, Lantern, Lavafall, Throne, Watcher } from "./Props";
import { Cinders, Eclipse, Meteors, Sky, type Strike } from "./Sky";
import { DISTANCE, SpaceContext, useSpace, VIEW, type Space, type Spot } from "./space";

const HAZE = "#0b1517";

/** Follows the page down. */
const Follow = ({ foot }: { foot: number }) => {
  const { ppu, shake, calm } = useSpace(), ease = useMemo(() => new THREE.Vector2(), []), scene = useThree((s) => s.scene), gl = useThree((s) => s.gl);
  const tint = useMemo(() => ({ top: new THREE.Color(HAZE), low: new THREE.Color("#150e0b") }), []), space = useSpace();
  useFrame(({ camera, pointer, clock }, dt) => {
    if (!calm) ease.lerp(pointer, 1 - Math.exp(-dt * 2.5));
    const t = clock.elapsedTime, y = -window.scrollY / ppu;
    camera.position.set(ease.x * 0.45 + Math.sin(t * 47) * shake.v * 0.14, y + ease.y * 0.16 + Math.cos(t * 39) * shake.v * 0.2, DISTANCE);
    // Warmer the further down it is.
    const deep = THREE.MathUtils.clamp(y / (space.bottom || -1), 0, 1);
    (scene.fog as THREE.Fog).color.copy(tint.top).lerp(tint.low, deep ** 1.6);
    (scene.background as THREE.Color).copy((scene.fog as THREE.Fog).color);
    // Only the plain at the top casts shadows.
    gl.shadowMap.autoUpdate = y > foot - 9;
  }, -1);
  return null;
};

/** Slows nobody down: if this computer struggles, the world is drawn a little less sharply. */
const Pace = () => {
  const setDpr = useThree((s) => s.setDpr), m = useMemo(() => ({ n: 0, slow: 0, level: 0 }), []);
  useFrame((_, dt) => {
    if (dt > 0.2) return;
    m.n++;
    if (dt > 0.024) m.slow++;
    if (m.n < 90) return;
    if (m.slow > 50 && m.level < 2) setDpr([1, 0.75][m.level++] * Math.min(1, devicePixelRatio));
    m.n = m.slow = 0;
  });
  return null;
};

const Walls = () => {
  const { edge, inner, bottom, lava, narrow, y } = useSpace();
  const top = (narrow ? -0.45 : -2.55) - CRUST + 1.4, low = bottom - 3;
  const mat = useMemo(() => { const m = lavaRock(lava, { color: "#273133", amount: 0.44, glow: 1.05 }); m.side = THREE.DoubleSide; return m; }, [lava]);
  const far = useMemo(() => { const m = lavaRock(lava, { color: "#10191b", amount: 0.2, glow: 0.35 }); m.side = THREE.DoubleSide; return m; }, [lava]);
  const [left, right, back] = useMemo(() => [cliff(-1, top, low, edge, inner, narrow ? 0.7 : 1), cliff(1, top, low, edge, inner, narrow ? 0.7 : 1), backdrop(top + 1, low, edge(-17) * 1.15)], [top, low, edge, inner, narrow]);
  const loose = useMemo(() => {
    const r = seeded(9), N = narrow ? 8 : 26;
    return Array.from({ length: N }, (_, i) => ({ s: (i % 2 ? 1 : -1) as 1 | -1, y: top - 5 - ((i + r() * 0.8) / N) * (top - low - 12), z: -6 + r() * 6, k: 0.52 + r() * 0.5, size: 0.16 + r() ** 2 * 0.62, a: r() * 6 }));
  }, [top, low, narrow]);
  const rock = useMemo(() => boulder(37, { crackScale: 0.3 }), []), stones = useRef<THREE.InstancedMesh>(null), o = useMemo(() => new THREE.Object3D(), []);
  const { calm } = useSpace();
  useFrame(({ clock }) => {
    const t = calm ? 0 : clock.elapsedTime;
    loose.forEach((l, i) => {
      o.position.set(l.s * edge(l.z) * (inner + (1 - inner) * l.k * 0.72), l.y + Math.sin(t * 0.5 + l.a) * 0.2, l.z);
      o.rotation.set(l.a + t * 0.1, l.a * 2 + t * 0.14, 0);
      o.scale.setScalar(l.size);
      o.updateMatrix();
      stones.current!.setMatrixAt(i, o.matrix);
    });
    stones.current!.instanceMatrix.needsUpdate = true;
  });
  const seat = y("throne");
  return (
    <>
      <mesh geometry={left} material={mat} raycast={() => null} />
      <mesh geometry={right} material={mat} raycast={() => null} />
      <mesh geometry={back} material={far} raycast={() => null} />
      <instancedMesh ref={stones} args={[rock, mat, loose.length]} frustumCulled={false} raycast={() => null} />
      {!narrow && <>
        <group position={[-edge(-1.2) * (inner + (1 - inner) * 0.86), top - 0.6, -1.2]}><Lavafall length={Math.max(8, top - (seat ?? low) - 4)} width={0.62} /></group>
        <group position={[edge(-1.2) * (inner + (1 - inner) * 0.88), top - (top - low) * 0.42, -1.2]}><Lavafall length={(top - low) * 0.58 - 2.4} width={0.7} /></group>
      </>}
    </>
  );
};

/** Things on the walls, each beside its own part of the page. */
const Fittings = () => {
  const { edge, inner, y, narrow } = useSpace();
  const model = useLoader(IgnoLoader, IGNO_MODEL);
  const furnace = useMemo(() => ({ value: 0.5 }), []);
  const mask = useMemo(() => ({ geo: maskGeometry([model.parts.gold, model.parts.red]), mat: maskMaterial(furnace, "#6d7a76") }), [model, furnace]);
  /** Middle of the empty strip beside the content, at depth z. */
  const strip = (side: 1 | -1, z: number, share = 0.5) => side * edge(z) * (inner + (1 - inner) * share);
  // On a wide screen things can be their full size; on a laptop the strip is narrow.
  const size = Math.min(1, (edge(0) * (1 - inner)) / 2.1);
  const at = (name: string, side: 1 | -1, up: number, z: number, node: JSX.Element, share = 0.5, k = 1) => {
    const mid = y(name);
    return mid === undefined ? null : <group key={name + side + up} position={[strip(side, z, share), mid + up, z]} scale={size * k}>{node}</group>;
  };
  const clock = y("clock");
  if (narrow) return clock === undefined ? null : <>{([-1, 1] as const).map((s) => <group key={s} position={[s * edge(0), clock, -1]}><Clockwork side={s} /></group>)}</>;
  return (
    <>
      {clock !== undefined && ([-1, 1] as const).map((s) => <group key={s} position={[s * edge(-0.5) * 0.8, clock, -0.5]}><Clockwork side={s} /></group>)}
      {at("lineup", -1, 1.2, 0.4, <Brazier side={-1} />)}
      {at("lineup", 1, 1.2, 0.4, <Brazier side={1} />)}
      {at("business-ladder", -1, 5, 0.2, <Lantern seed={3} chain={3.6} />)}
      {at("business-ladder", 1, -0.4, 0.4, <Brazier side={1} />)}
      {at("startup-valley", 1, 5.4, 0.2, <Lantern seed={8} chain={4.4} />)}
      {at("startup-valley", -1, 0.2, 0.4, <Brazier side={-1} green />)}
      {at("communication-workshop", -1, 5.2, 0.2, <Bell chain={4} />, 0.5, 1.1)}
      {at("communication-workshop", 1, -0.6, 0.4, <Brazier side={1} />)}
      {at("quiz", 1, 0.2, 0.2, <Watcher side={1} geo={mask.geo} mat={mask.mat} furnace={furnace} />, 0.52, 0.8)}
      {at("quiz", -1, 5, 0.2, <Lantern seed={12} chain={3.4} />)}
      {at("idea-point", -1, -0.9, 0.6, <Crystals side={-1} />, 0.55, 1.15)}
      {at("idea-point", 1, 5, 0.2, <Lantern seed={5} chain={4} />)}
      {at("schedule", -1, 5.2, 0.4, <Brazier side={-1} />, 0.7)}
      {at("questions", 1, 4.6, 0.2, <Lantern seed={21} chain={3} />, 0.7)}
      {["startup-valley", "quiz", "schedule"].map((n, i) => at(n, i % 2 ? 1 : -1, 7.5, -1.4, <Chain length={5 + i} size={1.6} />, 0.72))}
    </>
  );
};

const Surface = ({ intro, start, lord, sun, stand, seat }: { intro: boolean; start: boolean; lord: MutableRefObject<LordHandle | null>; sun: { v: number }; stand: { x: number; y: number; z: number; scale: number }; seat?: { x: number; y: number; z: number; scale: number } }) => {
  const { lava, narrow } = useSpace();
  const ground = useMemo(() => ({ open: { v: 0 }, heat: { v: 0 }, burst: { v: 0 }, wave: { v: 1 }, sun }), [sun]);
  const plain = useMemo(() => crust(stand.y, stand.x), [stand.x, stand.y]);
  const mat = useMemo(() => { const m = lavaRock(lava, { color: "#242e30", amount: 0.5, glow: 1.1 }); m.side = THREE.DoubleSide; return m; }, [lava]);
  const strike = useRef<Strike | null>(null), live = useRef(true), ring = useRef<THREE.Mesh>(null), group = useRef<THREE.Group>(null);
  const limits = useMemo(() => ({ x: 7, zMin: -4.4, zMax: 1.9 }), []);
  useFrame(({ camera }) => {
    const seen = camera.position.y > stand.y - CRUST - 7;
    live.current = seen && start;
    group.current!.visible = seen;
    lava.uHeat.value = 0.62 + Math.max(0, ground.heat.v - 0.6) * 1.1;
    ring.current!.visible = ground.wave.v < 1;
    ring.current!.scale.setScalar(1 + ground.wave.v * 9);
    (ring.current!.material as THREE.MeshBasicMaterial).opacity = (1 - ground.wave.v) * 0.7;
  });
  return (
    <>
      <group ref={group}>
        <Sky foot={stand.y} on={sun} strike={(p) => strike.current?.(p)} />
        <Eclipse position={[stand.x * 3 + (narrow ? 0 : 0.6), stand.y * 3 + (narrow ? 10.4 : 12.3), -40]} size={narrow ? 6.4 : 9.4} on={sun} />
        <mesh geometry={plain} material={mat} receiveShadow raycast={() => null} />
        <group position={[stand.x, stand.y + 0.05, 0]} scale={stand.scale}>
          <Cracks open={ground.open} heat={ground.heat} limits={limits} />
          <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.06} raycast={() => null}><ringGeometry args={[0.93, 1, 72]} /><meshBasicMaterial color="#ffb347" transparent depthWrite={false} toneMapped={false} /></mesh>
        </group>
      </group>
      <group position={[stand.x, stand.y, 0]} scale={stand.scale}><Rubble open={ground.open} burst={ground.burst} color="#2b3739" /></group>
      <Meteors handle={strike} foot={stand.y} live={live} />
      <Lord stand={stand} seat={seat} intro={intro} start={start} ground={ground} handle={lord} />
    </>
  );
};

/** Draws the first frame once the shaders are built, then says so. */
const Ready = ({ onReady }: { onReady: () => void }) => {
  const { gl, scene, camera, advance } = useThree();
  useEffect(() => {
    let gone = false;
    void gl.compileAsync(scene, camera).catch(() => undefined).then(() => {
      if (gone) return;
      // Everything is drawn once now, seen or not. Its shapes are then ready, and nothing stutters further down the page.
      const hidden: THREE.Object3D[] = [], culled: THREE.Object3D[] = [];
      scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } if (o.frustumCulled) { culled.push(o); o.frustumCulled = false; } });
      gl.render(scene, camera);
      hidden.forEach((o) => { o.visible = false; });
      culled.forEach((o) => { o.frustumCulled = true; });
      advance(performance.now(), false);
      onReady();
    });
    return () => { gone = true; };
  }, [gl, scene, camera, advance, onReady]);
  return null;
};

const Inside = ({ spots, page, calm, start, lord, onReady }: { spots: Record<string, Spot>; page: number; calm: boolean; start: boolean; lord: MutableRefObject<LordHandle | null>; onReady: () => void }) => {
  const width = useThree((s) => s.size.width), height = useThree((s) => s.size.height);
  const lava = useMemo(() => { const l = createLava(); l.uHeat.value = 0.62; l.uFront.value = 1e4; return l; }, []);
  const [shake, jolt, sun] = useMemo(() => [{ v: 0 }, { v: 0 }, { v: 0 }], []);
  const space = useMemo<Space>(() => {
    const aspect = width / height, ppu = height / VIEW, narrow = width < 1024;
    const y = (name: string) => { const s = spots[name]; return s && VIEW / 2 - (s.top + s.height / 2) / ppu; };
    return {
      aspect, narrow, calm, ppu, y, lava, shake, jolt, spot: (n) => spots[n], bottom: VIEW / 2 - page / ppu,
      inner: narrow ? 0.94 : Math.min(0.84, 1120 / width + 0.005),
      edge: (z) => Math.tan(THREE.MathUtils.degToRad(15)) * aspect * (DISTANCE - z),
    };
  }, [width, height, spots, page, calm, lava, shake, jolt]);
  const { narrow, aspect } = space;
  const stand = useMemo(() => narrow
    ? { x: 0, y: aspect > 0.75 ? -1.6 : -0.45, z: 0, scale: aspect > 0.75 ? 1 : 0.86 }
    : { x: 0.235 * VIEW * Math.min(aspect, 1.9), y: -2.55, z: 0, scale: 0.98 }, [narrow, aspect]);
  const throne = space.y("throne"), lake = space.y("lake");
  const seat = useMemo(() => (throne === undefined ? undefined : { x: 0, y: throne - (narrow ? 0.6 : 0.8), z: 0.1, scale: narrow ? 0.72 : 0.86 }), [throne, narrow]);
  useFrame(({ clock }) => { lava.uTime.value = calm ? 0 : clock.elapsedTime; });
  return (
    <SpaceContext.Provider value={space}>
      <Follow foot={stand.y} />
      <Pace />
      <Surface intro={!calm} start={start} lord={lord} sun={sun} stand={stand} seat={seat} />
      <Walls />
      <Fittings />
      {seat && <group position={[seat.x, seat.y, seat.z - 0.15]} scale={seat.scale}><Throne lava={lava} /></group>}
      {lake !== undefined && <group position={[0, lake - 1.2, 0]}><Lake lava={lava} /></group>}
      <Cinders count={narrow ? 60 : 170} />
      <Ready onReady={onReady} />
    </SpaceContext.Provider>
  );
};

/** Where the parts of the page are, measured again whenever its length changes. */
function useSpots(root: RefObject<HTMLElement>) {
  const [map, setMap] = useState<{ spots: Record<string, Spot>; page: number }>();
  useLayoutEffect(() => {
    const el = root.current!;
    let timer = 0;
    const read = () => {
      const top = el.getBoundingClientRect().top, spots: Record<string, Spot> = {};
      el.querySelectorAll<HTMLElement>("[data-world]").forEach((n) => { const r = n.getBoundingClientRect(); spots[n.dataset.world!] = { top: Math.round(r.top - top), height: Math.round(r.height) }; });
      const next = { spots, page: Math.round((el.querySelector<HTMLElement>("[data-world-end]")?.getBoundingClientRect().top ?? top + el.offsetHeight) - top) };
      setMap((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
    };
    read();
    // Opening a question or a game changes the page a little at a time. Wait until it has settled.
    const ro = new ResizeObserver(() => { window.clearTimeout(timer); timer = window.setTimeout(read, 260); });
    ro.observe(el);
    return () => { ro.disconnect(); window.clearTimeout(timer); };
  }, [root]);
  return map;
}

/** The burning world behind the whole fest page. It stays on the screen, and its camera goes down as the page is scrolled. */
const DoomWorld = ({ root, lord, calm }: { root: RefObject<HTMLElement>; lord: MutableRefObject<LordHandle | null>; calm: boolean }) => {
  const map = useSpots(root);
  const [ready, setReady] = useState(false), [start, setStart] = useState(false);
  const drawn = useCallback(() => { setReady(true); gate.built(); }, []);
  useEffect(() => (ready ? gate.whenOpen(() => setStart(true)) : undefined), [ready]);
  if (!map) return null;
  return (
    <Canvas
      className="!fixed inset-0 !h-[100lvh]"
      shadows="soft"
      dpr={[1, innerWidth < 1024 ? 1.25 : 1.5]}
      resize={{ scroll: false }}
      frameloop={ready ? "always" : "never"}
      gl={{ antialias: true, toneMapping: THREE.NeutralToneMapping, powerPreference: "high-performance" }}
      camera={{ fov: 30, near: 0.5, far: 130, position: [0, 0, DISTANCE] }}
      eventSource={root as MutableRefObject<HTMLElement>}
      eventPrefix="client"
      style={{ opacity: ready ? 1 : 0, transition: "opacity .7s", pointerEvents: "none" }}
      aria-hidden="true"
    >
      <color attach="background" args={[HAZE]} />
      <fog attach="fog" args={[HAZE, 19, 44]} />
      <Studio />
      <Suspense fallback={null}><Inside {...map} calm={calm} start={start} lord={lord} onReady={drawn} /></Suspense>
    </Canvas>
  );
};

export default DoomWorld;

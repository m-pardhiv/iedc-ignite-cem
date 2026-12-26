import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject, type RefObject } from "react";
import { Canvas, events, useFrame, useLoader, useThree, type RootState } from "@react-three/fiber";
import * as THREE from "three";
import { Cracks, Rubble } from "@/components/three/impact";
import { IGNO_MODEL, IgnoLoader } from "@/components/three/ignoModel";
import { useDrawing, useSharpness } from "@/components/three/pace";
import Studio from "@/components/three/Studio";
import { boulder, createLava, lavaRock, seeded } from "@/components/three/world/rock";
import { gate } from "../gate";
import { hammered } from "./iron";
import { backdrop, cliff, CRUST, crust, keep, release } from "./land";
import { Lord, type LordHandle } from "./Lord";
import { maskGeometry, maskMaterial } from "./mask";
import { Bell, Brazier, Chain, Clockwork, Crystals, Lake, Lantern, Lavafall, Throne, Watcher } from "./Props";
import { Cinders, Eclipse, Meteors, Sky, type Strike } from "./Sky";
import { DISTANCE, SpaceContext, useSpace, VIEW, type Space, type Spot } from "./space";

const HAZE = "#0b1517";

/**
 * How far the picture runs on past the top and bottom of the screen, in pixels. A phone moves the
 * page by itself, a moment before a new picture can be drawn. This is what comes into view until then.
 */
const SPARE = matchMedia("(pointer: coarse)").matches ? 60 : 16;

/**
 * Follows the page down. The picture lies on the page like any other part of it, and is moved
 * to the screen in the same step as it is drawn. So the rock never slides about behind the words.
 */
const Follow = ({ foot, holder, running }: { foot: number; holder: RefObject<HTMLElement>; running: boolean }) => {
  const { ppu, shake, calm } = useSpace(), ease = useMemo(() => new THREE.Vector2(), []), scene = useThree((s) => s.scene), height = useThree((s) => s.size.height), camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const top = useRef(foot), at = useRef(NaN);
  top.current = foot;
  // Only the plain at the top casts shadows.
  const draw = useDrawing({ shadowed: () => camera.position.y > top.current - 9 });
  useEffect(() => { if (running) draw.start(); else draw.stop(); }, [running, draw]);
  useLayoutEffect(() => {
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(height / 2 / ppu / DISTANCE));
    camera.updateProjectionMatrix();
  }, [camera, height, ppu]);
  const tint = useMemo(() => ({ top: new THREE.Color(HAZE), low: new THREE.Color("#150e0b") }), []), space = useSpace();
  useFrame(({ camera, pointer, clock }, dt) => {
    if (!calm) ease.lerp(pointer, 1 - Math.exp(-dt * 2.5));
    const t = clock.elapsedTime, down = window.scrollY, y = -down / ppu;
    if (at.current !== down) holder.current!.style.transform = `translate3d(0, ${(at.current = down) - SPARE}px, 0)`;
    camera.position.set(ease.x * 0.12 + Math.sin(t * 47) * shake.v * 0.05, y + ease.y * 0.04 + Math.cos(t * 39) * shake.v * 0.07, DISTANCE);
    // Warmer the further down it is.
    const deep = THREE.MathUtils.clamp(y / (space.bottom || -1), 0, 1);
    (scene.fog as THREE.Fog).color.copy(tint.top).lerp(tint.low, deep ** 1.6);
    (scene.background as THREE.Color).copy((scene.fog as THREE.Fog).color);
  }, -1);
  return null;
};

const Walls = () => {
  const { edge, inner, bottom, lava, narrow, y } = useSpace();
  // They go a little deeper than they have to, so that a page that grows by one answer keeps its walls.
  const top = (narrow ? -0.45 : -2.55) - CRUST + 1.4, low = Math.floor((bottom - 3) / 12) * 12;
  const mat = useMemo(() => { const m = lavaRock(lava, { color: "#273133", amount: 0.44, glow: 1.05 }); m.side = THREE.DoubleSide; return m; }, [lava]);
  const far = useMemo(() => { const m = lavaRock(lava, { color: "#10191b", amount: 0.2, glow: 0.35 }); m.side = THREE.DoubleSide; return m; }, [lava]);
  const [left, right, back] = useMemo(() => {
    const detail = narrow ? 0.7 : 1, wall = (side: 1 | -1) => keep(`wall${side}`, () => cliff(side, top, low, edge, inner, detail), top, low, edge(0), inner, detail);
    return [wall(-1), wall(1), keep("back", () => backdrop(top + 1, low, edge(-17) * 1.15), top, low, edge(-17))];
  }, [top, low, edge, inner, narrow]);
  const loose = useMemo(() => {
    const r = seeded(9), N = narrow ? 8 : 26;
    return Array.from({ length: N }, (_, i) => ({ s: (i % 2 ? 1 : -1) as 1 | -1, y: top - 5 - ((i + r() * 0.8) / N) * (top - low - 12), z: -6 + r() * 6, k: 0.52 + r() * 0.5, size: 0.16 + r() ** 2 * 0.62, a: r() * 6 }));
  }, [top, low, narrow]);
  const rock = useMemo(() => boulder(37, { crackScale: 0.3 }), []), stones = useRef<THREE.InstancedMesh>(null), o = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => {
    loose.forEach((l, i) => {
      o.position.set(l.s * edge(l.z) * (inner + (1 - inner) * l.k * 0.72), l.y, l.z);
      o.rotation.set(l.a, l.a * 2, 0);
      o.scale.setScalar(l.size);
      o.updateMatrix();
      stones.current!.setMatrixAt(i, o.matrix);
    });
    stones.current!.instanceMatrix.needsUpdate = true;
  }, [loose, edge, inner, o]);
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
const Fittings = () => (useSpace().narrow ? <PhoneFittings /> : <WideFittings />);

/** A phone has no room beside the content, so there it is only the clockwork. */
const PhoneFittings = () => {
  const { edge, y } = useSpace(), clock = y("clock");
  return clock === undefined ? null : <>{([-1, 1] as const).map((s) => <group key={s} position={[s * edge(0), clock, -1]}><Clockwork side={s} /></group>)}</>;
};

const WideFittings = () => {
  const { edge, inner, y } = useSpace();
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

const Surface = ({ step, intro, start, lord, sun, stand, seat }: { step: number; intro: boolean; start: boolean; lord: MutableRefObject<LordHandle | null>; sun: { v: number }; stand: { x: number; y: number; z: number; scale: number }; seat?: { x: number; y: number; z: number; scale: number } }) => {
  const { lava, narrow } = useSpace();
  const ground = useMemo(() => ({ open: { v: 0 }, heat: { v: 0 }, burst: { v: 0 }, wave: { v: 1 }, sun }), [sun]);
  const plain = useMemo(() => keep("crust", () => crust(stand.y, stand.x), stand.y, stand.x), [stand.x, stand.y]);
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
      {step > 1 && <Meteors handle={strike} foot={stand.y} live={live} />}
      {step > 2 && <Lord stand={stand} seat={seat} intro={intro} start={start} ground={ground} handle={lord} />}
    </>
  );
};

/** A moment for the browser to put a picture on the screen. */
const breath = () => new Promise<void>((go) => { requestAnimationFrame(() => window.setTimeout(go, 0)); });

/** Draws the first frame once the shaders are built, then says so. */
const Ready = ({ onReady }: { onReady: () => void }) => {
  const { gl, scene, camera } = useThree(), { once } = useDrawing();
  useEffect(() => {
    let gone = false;
    void gl.compileAsync(scene, camera).catch(() => undefined).then(async () => {
      // Everything is drawn once now, seen or not. Its shapes are then ready, and nothing stutters further down the page.
      // It goes a few things at a time, because all of it at once would stop a phone dead.
      const things: THREE.Object3D[] = [];
      scene.traverse((o) => { if ("material" in o) things.push(o); });
      const aside = new THREE.Layers();
      aside.disableAll();
      gl.shadowMap.autoUpdate = false;
      for (let i = 0; i < things.length && !gone; i += 6) {
        const now = new Set(things.slice(i, i + 6)), back: (() => void)[] = [];
        scene.traverse((o) => {
          const { visible, frustumCulled, layers } = o;
          back.push(() => { o.visible = visible; o.frustumCulled = frustumCulled; o.layers = layers; });
          o.visible = true;
          o.frustumCulled = false;
          if ("material" in o && !now.has(o)) o.layers = aside;
        });
        gl.render(scene, camera);
        back.forEach((undo) => undo());
        await breath();
      }
      if (gone) return;
      once();
      onReady();
    });
    return () => { gone = true; };
  }, [gl, scene, camera, once, onReady]);
  return null;
};

const Inside = ({ holder, running, spots, page, calm, start, lord, onReady }: { holder: RefObject<HTMLElement>; running: boolean; spots: Record<string, Spot>; page: number; calm: boolean; start: boolean; lord: MutableRefObject<LordHandle | null>; onReady: () => void }) => {
  const width = useThree((s) => s.size.width), height = useThree((s) => s.size.height) - SPARE * 2;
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
  // Built one part after another with a breath between them, so that the page never freezes for long.
  const model = useLoader(IgnoLoader, IGNO_MODEL), [step, setStep] = useState(0);
  useEffect(() => {
    if (step > 4) return;
    let gone = false;
    void (async () => {
      await breath();
      // Slow to make, and wanted by what comes next. After this they are kept.
      if (step === 1) for (const make of [hammered, () => maskGeometry([model.parts.gold, model.parts.red])]) { if (gone) return; make(); await breath(); }
      if (!gone) setStep(step + 1);
    })();
    return () => { gone = true; };
  }, [step, model]);
  return (
    <SpaceContext.Provider value={space}>
      <Follow foot={stand.y} holder={holder} running={running} />
      <Surface step={step} intro={!calm} start={start} lord={lord} sun={sun} stand={stand} seat={seat} />
      {step > 0 && <Walls />}
      {step > 3 && <Fittings />}
      {step > 4 && seat && <group position={[seat.x, seat.y, seat.z - 0.15]} scale={seat.scale}><Throne lava={lava} /></group>}
      {step > 4 && lake !== undefined && <group position={[0, lake - 1.2, 0]}><Lake lava={lava} /></group>}
      <Cinders count={narrow ? 60 : 170} />
      {step > 4 && <Ready onReady={onReady} />}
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

/** Where a press is in the picture. The page takes the presses, and the picture is a little taller than the screen. */
const pointing = (store: Parameters<typeof events>[0]) => ({
  ...events(store),
  compute: (e: { clientX: number; clientY: number }, { pointer, raycaster, camera, size }: RootState) => {
    pointer.set((e.clientX / size.width) * 2 - 1, 1 - ((e.clientY + SPARE) / size.height) * 2);
    raycaster.setFromCamera(pointer, camera);
  },
});

/** The burning world behind the whole fest page. It stays on the screen, and its camera goes down as the page is scrolled. */
const DoomWorld = ({ root, lord, calm }: { root: RefObject<HTMLElement>; lord: MutableRefObject<LordHandle | null>; calm: boolean }) => {
  const map = useSpots(root);
  const [ready, setReady] = useState(false), [start, setStart] = useState(false);
  const drawn = useCallback(() => { setReady(true); gate.built(); }, []);
  useEffect(() => release, []);
  useEffect(() => (ready ? gate.whenOpen(() => setStart(true)) : undefined), [ready]);
  const holder = useRef<HTMLDivElement>(null), dpr = useSharpness(innerWidth < 1024 ? 1.25 : 1.5);
  if (!map) return null;
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
    <div ref={holder} className="absolute inset-x-0 top-0 will-change-transform" style={{ height: `calc(100lvh + ${SPARE * 2}px)`, transform: `translate3d(0, ${scrollY - SPARE}px, 0)` }}>
    <Canvas
      shadows="soft"
      dpr={dpr}
      resize={{ scroll: false }}
      frameloop="never"
      gl={{ antialias: true, toneMapping: THREE.NeutralToneMapping, powerPreference: "high-performance" }}
      camera={{ fov: 30, near: 0.5, far: 130, position: [0, 0, DISTANCE] }}
      eventSource={root as MutableRefObject<HTMLElement>}
      events={pointing}
      style={{ opacity: ready ? 1 : 0, transition: "opacity .7s", pointerEvents: "none" }}
    >
      <color attach="background" args={[HAZE]} />
      <fog attach="fog" args={[HAZE, 19, 44]} />
      <Studio />
      <Suspense fallback={null}><Inside {...map} holder={holder} running={ready} calm={calm} start={start} lord={lord} onReady={drawn} /></Suspense>
    </Canvas>
    </div>
    </div>
  );
};

export default DoomWorld;

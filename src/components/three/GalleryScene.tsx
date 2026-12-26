import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { gsap } from "gsap";
import { Bulb, FLAME, Gloss, GOLD, PAPER, PETROL } from "./models";
import Studio from "./Studio";
import { Draw, useSharpness } from "./pace";
import { usePointer, Warm } from "./stage";
import { useIgno } from "./useIgno";
import { Drifting } from "./world/Drifting";
import { Halo, isle } from "./world/isle";
import { boulder, createLava, lavaRock } from "./world/rock";

/** Everything here is laid out from the page itself, in pixels. This many make one unit in 3D. */
const U = 60;
/** Igno's height on the page, and in his own units, flame and all. */
const HIGH = 108, TALL = 5.4;
const TILT = 0.2;
/** How many rocks Igno can take before the round is over. */
export const LIVES = 3;
/** Seconds until things fall at full speed. */
const BUILD_UP = 50;
const IDEAS = 5, ROCKS = 5;

export interface GalleryHandle {
  start: () => void;
  /** The camera's flash goes off. */
  snap: () => void;
}

interface Props {
  handle: MutableRefObject<GalleryHandle | null>;
  /** What the canvas lies over. */
  area: RefObject<HTMLElement>;
  /** Where things fall. Its foot is where Igno's rock hangs. */
  field: RefObject<HTMLElement>;
  /** Where the camera stands. */
  spot: RefObject<HTMLElement>;
  /** Where Igno should go, in pixels across the field, or which way to run. */
  aim: MutableRefObject<{ x: number | null; dir: number }>;
  onScore: (score: number) => void;
  onLives: (lives: number) => void;
  onEnd: () => void;
  calm: boolean;
}

interface Box { x: number; y: number; w: number; h: number }
interface Layout { w: number; h: number; field: Box; spot: Box; margin: number }
interface Item { idea: boolean; on: boolean; x: number; y: number; v: number; age: number; spin: number }

/** A small camera, about 2.4 units wide, facing you. */
const PhotoCamera = ({ flash }: { flash: { v: number } }) => {
  const bulb = useRef<THREE.MeshBasicMaterial>(null), glare = useRef<THREE.Group>(null);
  const tone = useMemo(() => ({ off: new THREE.Color("#BFE3E6"), on: new THREE.Color("#FFFFFF") }), []);
  useFrame(() => {
    bulb.current!.color.lerpColors(tone.off, tone.on, flash.v);
    glare.current!.scale.setScalar(Math.max(0.0001, flash.v));
  });
  const ring = (radius: number, z: number, depth: number, color: string) => (
    <mesh position={[0, -0.05, z]} rotation-x={Math.PI / 2}><cylinderGeometry args={[radius, radius, depth, 44]} /><Gloss color={color} /></mesh>
  );
  return (
    <>
      <RoundedBox args={[2.4, 1.5, 0.8]} radius={0.18} smoothness={4}><Gloss color={PAPER} /></RoundedBox>
      <RoundedBox args={[2.44, 0.74, 0.84]} radius={0.08} smoothness={3} position={[0, -0.1, 0]}><Gloss color={PETROL} /></RoundedBox>
      <RoundedBox args={[0.92, 0.36, 0.6]} radius={0.1} smoothness={3} position={[0, 0.86, 0]}><Gloss color={PAPER} /></RoundedBox>
      <mesh position={[-0.82, 0.8, 0]}><cylinderGeometry args={[0.17, 0.17, 0.18, 28]} /><Gloss color={FLAME} glow={0.2} /></mesh>
      {ring(0.64, 0.5, 0.34, PAPER)}
      {ring(0.54, 0.62, 0.3, "#0D3440")}
      {ring(0.42, 0.7, 0.2, GOLD)}
      {ring(0.35, 0.74, 0.2, "#071F28")}
      <mesh position={[-0.12, 0.1, 0.86]}><circleGeometry args={[0.085, 20]} /><meshBasicMaterial color="#CFF3F5" toneMapped={false} /></mesh>
      <mesh position={[0.86, 0.5, 0.42]}><circleGeometry args={[0.13, 24]} /><meshBasicMaterial ref={bulb} toneMapped={false} /></mesh>
      <group ref={glare} position={[0, 0.3, 1.4]}><Halo scale={6.5} opacity={1} /></group>
    </>
  );
};

const Set = ({ active, onReady, handle, area, field, spot, aim, onScore, onLives, onEnd, calm }: Props & { active: boolean; onReady: () => void }) => {
  const { camera, size } = useThree();
  const rig = useIgno(), pointer = usePointer();
  const [at, setAt] = useState<Layout | null>(null);

  const lava = useMemo(() => { const l = createLava(); l.uFront.value = 1e3; l.uHeat.value = 0.8; return l; }, []);
  const [ledge, ledgeB, stones] = useMemo(() => [isle(12), isle(41), [11, 23, 37].map((s) => boulder(s, { crackScale: 0.2 }))], []);
  const [ground, stone, hot] = useMemo(() => [lavaRock(lava, { color: "#17414E", amount: 0.55, glow: 1.1 }), lavaRock(lava, { color: "#15404D", amount: 0.5 }), lavaRock(lava, { color: "#1B4653", amount: 0.8, glow: 1.5 })], [lava]);
  const fx = useMemo(() => ({ jolt: { v: 0 }, heat: { v: 0 }, flash: { v: 0 }, kick: { v: 0 } }), []);

  const game = useMemo(() => ({ on: false, time: 0, lives: LIVES, next: 0, score: 0, stun: 0, x: 0, v: 0, cheer: 0 }), []);
  const items = useMemo<Item[]>(() => Array.from({ length: IDEAS + ROCKS }, (_, i) => ({ idea: i < IDEAS, on: false, x: 0, y: 0, v: 0, age: 0, spin: 0 })), []);
  const puffs = useMemo(() => Array.from({ length: 3 }, () => ({ x: 0, y: 0, life: 0 })), []);
  const shapes = useRef<(THREE.Group | null)[]>([]), glows = useRef<(THREE.Group | null)[]>([]);
  const body = useRef<THREE.Group>(null), shot = useRef<THREE.Group>(null);

  const measure = useCallback(() => {
    const a = area.current?.getBoundingClientRect(), f = field.current?.getBoundingClientRect(), s = spot.current?.getBoundingClientRect(), wrap = field.current?.closest<HTMLElement>(".wrap");
    if (!a?.width || !f || !s || !wrap) return;
    const box = (r: DOMRect): Box => ({ x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height });
    const next: Layout = { w: a.width, h: a.height, field: box(f), spot: box(s), margin: wrap.getBoundingClientRect().left + parseFloat(getComputedStyle(wrap).paddingLeft) - a.left };
    setAt((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
  }, [area, field, spot]);
  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    [area, field, spot].forEach((r) => r.current && ro.observe(r.current));
    void document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [measure, area, field, spot, size]);

  useLayoutEffect(() => {
    const cam = camera as THREE.OrthographicCamera;
    cam.zoom = U;
    cam.updateProjectionMatrix();
  }, [camera, size]);

  useEffect(() => {
    handle.current = {
      start: () => {
        items.forEach((i) => { i.on = false; });
        Object.assign(game, { on: true, time: 0, lives: LIVES, next: 0.3, score: 0, stun: 0 });
        rig.stop();
        Object.assign(rig.pose, { y: 0, flip: 0, roll: 0, squash: 1, armsUp: 0, wave: 0, shock: 0, turn: 0 });
        rig.play("hop");
      },
      snap: () => {
        gsap.fromTo(fx.flash, { v: 1 }, { v: 0, duration: calm ? 0.2 : 0.7, ease: "power2.out", overwrite: true });
        if (!calm) gsap.fromTo(fx.kick, { v: 1 }, { v: 0, duration: 0.8, ease: "elastic.out(1, 0.4)", overwrite: true });
      },
    };
    return () => { handle.current = null; };
  }, [handle, game, items, rig, fx, calm]);
  useEffect(() => () => { rig.stop(); gsap.killTweensOf(Object.values(fx)); }, [rig, fx]);

  const X = (px: number) => (px - (at?.w ?? 0) / 2) / U, Y = (px: number) => ((at?.h ?? 0) / 2 - px) / U;
  const scale = HIGH / (TALL * U);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05), t = calm ? 0 : clock.elapsedTime, p = rig.pose;
    lava.uTime.value = t;
    lava.uHeat.value = 0.8 + fx.heat.v * 0.7;
    if (!at) return;
    const f = at.field, floor = f.h - 84, reach = f.w / 2 - 30;
    const puff = (x: number, y: number) => { const s = puffs.reduce((a, b) => (a.life < b.life ? a : b)); Object.assign(s, { x, y, life: 1 }); };

    /* ── Igno, measured from the middle of the field ── */
    game.stun = Math.max(0, game.stun - dt);
    const goal = !game.on ? 0 : aim.current.dir ? game.x + aim.current.dir * 90 : aim.current.x === null ? game.x : aim.current.x - f.w / 2;
    const want = game.stun ? 0 : THREE.MathUtils.clamp((THREE.MathUtils.clamp(goal, -reach, reach) - game.x) * 11, -460, 460);
    game.v += (want - game.v) * (1 - Math.exp(-dt * 16));
    game.x += game.v * dt;
    const pace = Math.min(1, Math.abs(game.v) / 200), running = pace > 0.12;
    p.run += ((running ? pace : 0) - p.run) * (1 - Math.exp(-dt * 12));
    if (game.on && !game.stun) {
      game.cheer = Math.max(0, game.cheer - dt * 3);
      p.turn += ((running ? Math.sign(game.v) * 0.9 : 0) - p.turn) * (1 - Math.exp(-dt * 10));
      p.armsUp += (0.55 + game.cheer * 0.45 - p.armsUp) * (1 - Math.exp(-dt * 10));
    }

    /* ── The round ── */
    if (game.on) {
      game.time += dt;
      const pressure = Math.min(1, game.time / BUILD_UP);
      game.next -= dt;
      if (game.next <= 0) {
        game.next = 0.78 - pressure * 0.3;
        const idea = Math.random() > 0.24 + pressure * 0.2, free = items.find((i) => i.idea === idea && !i.on);
        if (free) Object.assign(free, { on: true, x: (Math.random() * 2 - 1) * (reach - 6), y: 0, v: 128 + pressure * 115 + Math.random() * 40, age: 0, spin: Math.random() * 6 });
      }
      for (const i of items) {
        if (!i.on) continue;
        i.age += dt;
        i.y += i.v * dt;
        const near = Math.abs(i.x - game.x) < (i.idea ? 42 : 32), head = floor - HIGH * 0.92;
        if (near && !(game.stun && i.idea) && i.y > head && i.y < floor - 22) {
          i.on = false;
          puff(i.x, i.y);
          if (i.idea) { onScore(++game.score); game.cheer = 1; } else if (!game.stun) {
            onLives(--game.lives);
            game.stun = 0.95;
            fx.jolt.v++;
            rig.play("dizzy");
          }
        } else if (i.y > floor - 12) {
          i.on = false;
          if (!i.idea) puff(i.x, floor - 12);
        }
      }
      if (game.lives <= 0) {
        game.on = false;
        items.forEach((i) => { i.on = false; });
        if (!calm) { fx.jolt.v++; gsap.fromTo(fx.heat, { v: 1 }, { v: 0, duration: 1.8 }); }
        onEnd();
      }
    }

    /* ── Drawing ── */
    const cx = f.x + f.w / 2;
    items.forEach((i, k) => {
      const g = shapes.current[k]!;
      // Between rounds one idea hangs in the air above him. The others wait off the page rather than hidden, so they are ready.
      const idle = !game.on && k === 0;
      if (!i.on && !idle) { g.position.set(X(at.w + 400), 0, 0); return; }
      const grow = idle ? 1 : Math.min(1, i.age * 5);
      g.position.set(X(cx + (idle ? 0 : i.x)), Y(f.y + (idle ? Math.max(34, floor - HIGH - 62) + Math.sin(t * 1.3) * 5 : i.y)), 2);
      g.rotation.set(i.idea ? 0.1 : i.spin + i.age * 2, i.idea ? 0 : i.age * 1.4, i.idea ? Math.sin((idle ? t : i.age * 3) + k) * 0.22 : 0);
      g.scale.setScalar(grow * (i.idea ? 0.265 : 0.36));
    });
    puffs.forEach((s, k) => {
      s.life = Math.max(0, s.life - dt * 2.6);
      const g = glows.current[k]!;
      g.position.set(X(cx + s.x), Y(f.y + s.y), 5);
      g.scale.setScalar(s.life ? 0.5 + (1 - s.life) * 1.9 : 0.0001);
      (g.children[0] as THREE.Sprite).material.opacity = s.life;
    });

    rig.look.set(game.on ? 0 : pointer.current.x + 0.5, game.on ? 0.75 : pointer.current.y);
    rig.update(dt);
    body.current!.position.set(X(cx + game.x), Y(f.y + floor), 3);

    const s = shot.current!, k = fx.kick.v;
    s.position.set(X(at.spot.x + at.spot.w / 2), Y(at.spot.y + at.spot.h * 0.36) + Math.sin(t * 0.9) * 0.05 + k * 0.12, 1);
    s.rotation.set(0.12 - k * 0.3, -0.42 + pointer.current.x * 0.22, k * 0.08);
  });

  if (!at) return <group ref={body}><group ref={shot} />{items.map((_, i) => <group key={i} ref={(g) => { shapes.current[i] = g; }} />)}</group>;

  const wide = at.w >= 1280, clear = Math.max(6, at.margin - 12), f = at.field, s = at.spot;
  // As big as the empty edge of the page allows, so they never touch the words.
  const rocks = wide
    ? ([[-1, 0.2, 0.8], [-1, 0.86, 0.58], [1, 0.3, 0.62], [1, 0.72, 0.9]] as const).map(([side, y, k]) => {
        const r = Math.min(105, Math.max(26, clear / 0.86)) * k, inset = Math.min(clear - r * 1.02, r * 0.3);
        return { x: side < 0 ? inset : at.w - inset, y: at.h * y, r };
      })
    : [{ x: -8, y: at.h * 0.3, r: 26 }, { x: at.w + 8, y: at.h * 0.8, r: 28 }];

  return (
    <>
      {rocks.map((r, i) => <Drifting key={i} x={X(r.x)} y={Y(r.y)} r={r.r / U} seed={i * 3 + 2} geo={stones[i % 3]} mat={stone} jolt={fx.jolt} calm={calm} />)}

      <group position={[X(f.x + f.w / 2), Y(f.y + f.h - 86), 0]} rotation-x={TILT}>
        <mesh geometry={ledge} material={ground} scale={[(f.w + 16) / U / 1.72, 1.08, 1.25]} />
      </group>
      <group position={[X(s.x + s.w / 2), Y(s.y + s.h * 0.36 + 42), 0]} rotation-x={TILT}>
        <mesh geometry={ledgeB} material={ground} scale={[1.45, 0.7, 1.2]} />
      </group>
      <group ref={shot} scale={0.72}><PhotoCamera flash={fx.flash} /></group>

      {items.map((item, i) => (
        <group key={i} ref={(g) => { shapes.current[i] = g; }}>
          {item.idea ? <><Halo position={[0, 0.2, -1]} scale={5} opacity={0.75} /><Bulb /></> : <mesh geometry={stones[i % 3]} material={hot} />}
        </group>
      ))}
      {puffs.map((_, i) => <group key={i} ref={(g) => { glows.current[i] = g; }}><Halo scale={1} opacity={0} /></group>)}

      <group ref={body} scale={scale} rotation-x={TILT * 0.6}><primitive object={rig.object} /></group>
      <Warm active={active} onReady={onReady} />
    </>
  );
};

/** Igno's ledge with falling ideas on one side of the photos, a camera on the other, and a few stones. Never takes a click. */
const GalleryScene = ({ active, onReady, ...props }: Props & { active: boolean; onReady: () => void }) => {
  const [ready, setReady] = useState(false);
  const start = useCallback(() => { setReady(true); onReady(); }, [onReady]);
  const dpr = useSharpness(1.5, active);
  return (
    <Canvas
      orthographic
      dpr={dpr}
      resize={{ scroll: false }}
      frameloop="never"
      gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping }}
      camera={{ position: [0, 0, 30], zoom: U, near: 0.1, far: 60 }}
      style={{ pointerEvents: "none", opacity: ready ? 1 : 0, transition: "opacity .6s" }}
      aria-hidden="true"
    >
      <Studio />
      <Set active={active} onReady={start} {...props} />
      <Draw on={active && ready} />
    </Canvas>
  );
};

export default GalleryScene;

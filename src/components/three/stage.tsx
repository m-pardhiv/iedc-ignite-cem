import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { gsap } from "gsap";
import { IGNO_MOVES, type IgnoRig } from "./ignoRig";
import { hold } from "@/lib/hold";
import { Draw, useDrawing, useSharpness } from "./pace";
import Studio from "./Studio";

export const INK = "#06212A";

/**
 * Gets a scene ready while it is still out of sight: its shaders are built in the background,
 * then one frame is drawn in a quiet moment. Otherwise the page stops dead the first time you
 * scroll to it. Put it last in the canvas.
 *
 * With `onReady`, it always goes first, even if the scene is already in view. Keep the canvas still until then.
 */
export const Warm = ({ active, onReady }: { active: boolean; onReady?: () => void }) => {
  const { gl, scene, camera } = useThree(), { once } = useDrawing();
  const started = useRef(active);
  started.current ||= active;
  useEffect(() => {
    const skip = () => started.current && !onReady;
    if (skip()) return;
    let gone = false, timer = 0, scrolled = -1e4;
    const onScroll = () => { scrolled = performance.now(); };
    window.addEventListener("scroll", onScroll, { passive: true });
    const draw = () => {
      if (gone || skip()) return;
      if (hold.on || (!started.current && performance.now() - scrolled < 300)) timer = window.setTimeout(draw, 200);
      else {
        once();
        onReady?.();
      }
    };
    void gl.compileAsync(scene, camera).then(draw, () => undefined);
    return () => { gone = true; window.clearTimeout(timer); window.removeEventListener("scroll", onScroll); };
  }, [gl, scene, camera, once, onReady]);
  return null;
};

/** Shared canvas: same lighting, colour handling and fade-in for both Igno scenes. */
export const StageCanvas = ({ active, children }: { active: boolean; children: ReactNode }) => {
  // The first frame waits until the materials are built. Drawing straight away would freeze the page while it builds them.
  const [ready, setReady] = useState(false);
  const start = useCallback(() => setReady(true), []);
  const dpr = useSharpness(innerWidth < 768 ? 1.5 : 1.75, active);
  return (
    <Canvas
      shadows="soft"
      dpr={dpr}
      // Measuring on every scroll would redraw the whole scene's React tree while the page moves.
      resize={{ scroll: false }}
      frameloop="never"
      gl={{ antialias: true, toneMapping: THREE.NeutralToneMapping, powerPreference: "high-performance" }}
      camera={{ fov: 30, near: 0.5, far: 120 }}
      style={{ touchAction: "pan-y", opacity: ready ? 1 : 0, transition: "opacity .6s" }}
      aria-hidden="true"
    >
      <color attach="background" args={[INK]} />
      <Studio />
      {children}
      <Warm active={active} onReady={start} />
      <Draw on={active && ready} />
    </Canvas>
  );
};

/** Pointer position across the whole window, -1 to 1. */
export function usePointer() {
  const pointer = useRef(new THREE.Vector2());
  useEffect(() => {
    const track = (e: PointerEvent) => pointer.current.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    window.addEventListener("pointermove", track, { passive: true });
    return () => window.removeEventListener("pointermove", track);
  }, []);
  return pointer;
}

/** Poke Igno for a reaction, or drag to turn him round. */
export function useHandling(rig: IgnoRig, settled: MutableRefObject<boolean>) {
  const pokes = useRef(0);
  useEffect(() => () => { delete document.body.dataset.cursor; }, []);
  return {
    onPointerOver: () => { document.body.dataset.cursor = "grab"; },
    onPointerOut: () => { delete document.body.dataset.cursor; },
    onPointerDown: (e: ThreeEvent<PointerEvent>) => {
      if (!settled.current) return;
      e.stopPropagation();
      const from = { x: e.clientX, turn: rig.pose.turn };
      let moved = false;
      const move = (ev: PointerEvent) => {
        const dx = ev.clientX - from.x;
        if (Math.abs(dx) > 6) moved = true;
        if (moved) rig.pose.turn = from.turn + dx * 0.012;
      };
      const up = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", up);
        if (moved) gsap.to(rig.pose, { turn: Math.round(rig.pose.turn / (Math.PI * 2)) * Math.PI * 2, duration: 1.1, ease: "elastic.out(1, 0.6)" });
        else rig.play(IGNO_MOVES[pokes.current++ % 4]);
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    },
  };
}

/** Drifting embers, plus the burst when Igno lands. */
export const Embers = ({ burst, count = 26 }: { burst?: { v: number }; count?: number }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const N = burst ? count + 44 : count;
  const seeds = useMemo(() => Array.from({ length: N }, () => ({ a: Math.random() * 6.28, r: Math.random(), s: Math.random(), h: Math.random() })), [N]);
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    seeds.forEach((s, i) => {
      if (i < count || !burst) {
        const k = (t * (0.035 + s.s * 0.05) + s.h) % 1;
        o.position.set(Math.cos(s.a) * (3 + s.r * 9) + Math.sin(t * 0.6 + s.a) * 0.4, k * 9 - 0.5, Math.sin(s.a) * 5 - 2);
        o.scale.setScalar(Math.sin(k * Math.PI) * (0.035 + s.s * 0.05));
      } else {
        const v = burst.v, d = 1 - Math.pow(1 - v, 3);
        o.position.set(Math.cos(s.a) * d * (2 + s.r * 6), 0.3 + d * (1.5 + s.h * 5) - v * v * 3.4, Math.sin(s.a) * d * (1 + s.r * 3.5));
        o.scale.setScalar(v > 0 && v < 1 ? (1 - v) * (0.07 + s.s * 0.11) : 0);
      }
      o.rotation.set(t + s.a, t * 0.7, 0);
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, N]} frustumCulled={false}>
      <octahedronGeometry args={[1, 1]} />
      <meshBasicMaterial color="#FF9A3D" toneMapped={false} />
    </instancedMesh>
  );
};

/** Soft pool of light on the back wall, so the set never falls into flat black. */
export const Glow = () => {
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d")!;
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    r.addColorStop(0, "rgba(38,112,130,1)");
    r.addColorStop(0.45, "rgba(20,74,90,.55)");
    r.addColorStop(1, "rgba(6,33,42,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }, []);
  return (
    <mesh position={[0, 5, -50]} scale={[84, 54, 1]}>
      <planeGeometry />
      <meshBasicMaterial map={map} transparent fog={false} depthWrite={false} toneMapped={false} />
    </mesh>
  );
};

/** Stand with a ring of light round its foot. The ring brightens when it is `lit`. */
export const Podium = ({ position, radius, lit }: { position: [number, number, number]; radius: number; lit: boolean }) => {
  const ring = useRef<THREE.MeshBasicMaterial>(null);
  const tone = useMemo(() => ({ off: new THREE.Color("#2B7485"), on: new THREE.Color("#FFB347") }), []);
  useFrame((_, dt) => { ring.current?.color.lerp(lit ? tone.on : tone.off, 1 - Math.exp(-dt * 6)); });
  return (
    <group position={position}>
      <mesh receiveShadow castShadow><cylinderGeometry args={[radius, radius * 1.05, 0.34, 72]} /><meshPhysicalMaterial color="#1A5F70" roughness={0.5} clearcoat={0.4} /></mesh>
      <mesh position={[0, -0.13, 0]} rotation-x={Math.PI / 2}><torusGeometry args={[radius * 1.1, 0.032, 12, 96]} /><meshBasicMaterial ref={ring} color="#2B7485" toneMapped={false} /></mesh>
    </group>
  );
};

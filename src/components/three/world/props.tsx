import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { gsap } from "gsap";
import { Bulb, Rocket } from "../models";
import { useThrow } from "./useThrow";

/** The idea bulb. Tap it for an idea, or throw it. `anchor` follows the point just under it. */
export const IdeaBulb = ({ at, scale, power, anchor, onTap, calm }: {
  at: [number, number, number]; scale: number; power: { v: number }; anchor: THREE.Vector3; onTap: () => void; calm: boolean;
}) => {
  const ref = useRef<THREE.Group>(null);
  const { step, handlers } = useThrow({ onTap, upright: true });
  useFrame(({ clock }, delta) => {
    const s = step(Math.min(delta, 0.05)), t = calm ? 0 : clock.elapsedTime;
    const g = ref.current!;
    g.position.set(at[0] + s.x, at[1] + s.y + Math.sin(t * 0.8) * 0.16, at[2]);
    g.rotation.set(0.1, s.turn + Math.sin(t * 0.35) * 0.4, -0.2 + Math.sin(t * 0.6) * 0.07 - THREE.MathUtils.clamp(s.vx * 0.03, -0.5, 0.5));
    anchor.set(g.position.x, g.position.y - 1.75 * scale, g.position.z);
  });
  return (
    <group ref={ref} scale={scale} {...handlers}>
      <Bulb power={power} />
      {/* Easier to hit than the glass alone. */}
      <mesh><sphereGeometry args={[1.35, 12, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
    </group>
  );
};

const UP = new THREE.Vector3(0, 1, 0);

/** The rocket on its lap round the stage, trailing sparks. Tap it for a burst of speed. */
export const LapRocket = ({ reach, scale, height, calm }: { reach: number; scale: number; height: number; calm: boolean }) => {
  const ref = useRef<THREE.Group>(null);
  const trail = useRef<THREE.InstancedMesh>(null);
  const N = 90;
  const thrust = useMemo(() => ({ v: 0 }), []);
  const lap = useRef(-1.05);
  const tmp = useMemo(() => ({ p: new THREE.Vector3(), q: new THREE.Vector3(), o: new THREE.Object3D(), c: new THREE.Color(), hot: new THREE.Color("#FFD48A"), warm: new THREE.Color("#FF7A2F"), dim: new THREE.Color("#5A2413") }), []);
  // Out wide past the edges, behind Igno, and never across the words at the front.
  const path = (a: number, out: THREE.Vector3) =>
    out.set(Math.cos(a) * reach, height + Math.sin(a * 2 + 0.6) * 0.9 - Math.sin(a) * 1.1, -13 + Math.sin(a) * 6.5);

  const boost = () => {
    gsap.killTweensOf(thrust);
    gsap.timeline().to(thrust, { v: 1, duration: 0.25, ease: "power2.out" }).to(thrust, { v: 0, duration: 2.4, ease: "power2.inOut" }, "+=0.5");
  };

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05), { p, q, o, c, hot, warm, dim } = tmp;
    if (!calm) lap.current += dt * (0.2 + thrust.v * 1.5);
    const a = lap.current;
    path(a, p);
    path(a + 0.02, q).sub(p).normalize();
    ref.current!.position.copy(p);
    ref.current!.quaternion.setFromUnitVectors(UP, q);
    ref.current!.rotateY(a * 1.5);
    const gap = 0.0034 + thrust.v * 0.0036;
    for (let i = 0; i < N; i++) {
      const k = i / N;
      path(a - 0.1 * scale - i * gap, o.position);
      o.position.x += Math.sin(i * 7.3 + a * 30) * k * 0.12;
      o.position.y += Math.cos(i * 5.1 + a * 26) * k * 0.12;
      o.scale.setScalar(calm ? 0 : (1 - k) ** 1.2 * 0.19 * scale * (1 + thrust.v * 0.6));
      o.updateMatrix();
      trail.current!.setMatrixAt(i, o.matrix);
      trail.current!.setColorAt(i, k < 0.25 ? c.lerpColors(hot, warm, k * 4) : c.lerpColors(warm, dim, (k - 0.25) / 0.75));
    }
    trail.current!.instanceMatrix.needsUpdate = true;
    trail.current!.instanceColor!.needsUpdate = true;
  });

  return (
    <>
      <group
        ref={ref}
        scale={scale}
        onPointerDown={(e) => { e.stopPropagation(); boost(); }}
        onPointerOver={() => { document.body.dataset.cursor = "grab"; }}
        onPointerOut={() => { delete document.body.dataset.cursor; }}
      >
        {/* The model leans by itself; this stands it straight so it can point along its path. */}
        <group rotation-z={0.42}><Rocket thrust={thrust} /></group>
        <mesh><sphereGeometry args={[1.5, 10, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
      </group>
      <instancedMesh ref={trail} args={[undefined, undefined, N]} frustumCulled={false} raycast={() => null}>
        <icosahedronGeometry args={[1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </>
  );
};

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

/** A stone hanging in the air. Every time `jolt.v` goes up, it is shaken. */
export const Drifting = ({ x, y, r, seed, geo, mat, jolt, calm }: { x: number; y: number; r: number; seed: number; geo: THREE.BufferGeometry; mat: THREE.Material; jolt: { v: number }; calm: boolean }) => {
  const ref = useRef<THREE.Mesh>(null), s = useMemo(() => ({ y: 0, v: 0, spin: 0, felt: 0 }), []);
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05), t = calm ? 0 : clock.elapsedTime;
    if (s.felt !== jolt.v) { s.felt = jolt.v; if (!calm) { s.v += 1.5 + (seed % 3) * 0.4; s.spin += 1.1; } }
    s.v += (-s.y * 5 - s.v * 1.8) * dt;
    s.y += s.v * dt;
    s.spin *= Math.exp(-dt * 0.8);
    ref.current!.position.set(x, y + s.y + Math.sin(t * 0.5 + seed) * 0.12, 0);
    ref.current!.rotation.x += calm ? 0 : dt * (0.03 + s.spin * 0.4);
    ref.current!.rotation.y += calm ? 0 : dt * (0.05 + s.spin);
  });
  return <mesh ref={ref} geometry={geo} material={mat} scale={r} rotation={[seed, seed * 2, 0]} />;
};

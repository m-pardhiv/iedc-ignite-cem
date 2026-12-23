import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { boulder, ground, lavaRock, seeded, type Lava } from "./rock";
import { useThrow } from "./useThrow";

/** Half the width of the view at depth z, for keeping things at the screen's edge whatever its shape. */
export function useEdge() {
  const { size } = useThree();
  const aspect = size.width / size.height;
  return (z: number, distance: number) => Math.tan(THREE.MathUtils.degToRad(15)) * aspect * (distance - z);
}

/** One rock you can grab and throw. `jolt.v` counts landings; each one knocks it outward. */
export const LooseRock = ({ at, size, seed, geo, mat, jolt, calm }: {
  at: [number, number, number]; size: number; seed: number; geo: THREE.BufferGeometry; mat: THREE.Material; jolt: { v: number }; calm: boolean;
}) => {
  const ref = useRef<THREE.Mesh>(null);
  const { step, state, handlers } = useThrow({ loose: 3.2 });
  const felt = useRef(jolt.v);
  const rate = 0.05 + (seed % 7) * 0.012;
  useFrame(({ clock }, delta) => {
    const s = step(Math.min(delta, 0.05)), t = calm ? 0 : clock.elapsedTime;
    if (felt.current !== jolt.v) {
      felt.current = jolt.v;
      state.vx += Math.sign(at[0]) * (3 + (seed % 5));
      state.vy += 4 + (seed % 4);
      state.spin += 2.5;
    }
    ref.current!.position.set(at[0] + s.x, at[1] + s.y + Math.sin(t * 0.5 + seed) * 0.22, at[2]);
    ref.current!.rotation.set(seed + t * rate, seed * 2 + t * rate * 1.3, s.turn);
  });
  return <mesh ref={ref} geometry={geo} material={mat} scale={size} {...handlers} />;
};

/** Small far-off stones, drawn in one go. */
export const Debris = ({ geo, mat, calm }: { geo: THREE.BufferGeometry; mat: THREE.Material; calm: boolean }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const N = 24;
  const seeds = useMemo(() => {
    const r = seeded(31);
    return Array.from({ length: N }, () => {
      const z = -6 - r() * 24;
      return { x: (r() < 0.5 ? -1 : 1) * (5 + r() * (13 - z * 0.45)), y: -1.5 + r() * (9 - z * 0.12), z, s: 0.09 + r() * r() * 0.55, a: r() * 6.28, w: 0.1 + r() * 0.25 };
    });
  }, []);
  const o = useMemo(() => new THREE.Object3D(), []);
  const place = (t: number) => {
    seeds.forEach((s, i) => {
      o.position.set(s.x, s.y + Math.sin(t * 0.4 + s.a) * 0.3, s.z);
      o.rotation.set(s.a + t * s.w, s.a * 2 + t * s.w * 0.7, 0);
      o.scale.setScalar(s.s);
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => place(0), []);
  useFrame(({ clock }) => { if (!calm) place(clock.elapsedTime); });
  return <instancedMesh ref={ref} args={[geo, mat, N]} frustumCulled={false} raycast={() => null} />;
};

/** The land the stage stands in: ground, mountains, and rocks hanging in the air. */
export const World = ({ lava, jolt, distance, portrait, calm }: { lava: Lava; jolt: { v: number }; distance: number; portrait: boolean; calm: boolean }) => {
  const edge = useEdge();
  const land = useMemo(ground, []);
  const shapes = useMemo(() => [11, 23, 37].map((s) => boulder(s, { crackScale: 0.17 })), []);
  const [landMat, rockMat, stoneMat] = useMemo(
    () => [lavaRock(lava, { color: "#0B2D38", amount: 0.36 }), lavaRock(lava, { color: "#15404D", amount: 0.42 }), lavaRock(lava, { color: "#124050", amount: 0.3, glow: 0.7 })],
    [lava]
  );
  useFrame(({ clock }) => { lava.uTime.value = clock.elapsedTime; });

  // x is the distance in from the screen's edge, on the side given.
  const rocks = useMemo(() => {
    const list: [side: 1 | -1, inset: number, y: number, z: number, size: number][] = portrait
      ? [[-1, 0.5, 7.4, -4, 0.8], [1, 0.7, 5.6, -5, 0.62], [1, 0.2, 9, -8, 1], [-1, 0.4, 3.6, -7, 0.55]]
      : [[-1, 0.2, 4.2, 1, 0.62], [-1, 7.4, 3.4, -9, 0.6], [1, 7, 4.6, -8, 0.8], [1, 2.6, 5, -1, 0.95], [1, 5.6, 1.9, -5, 0.42], [1, 1, 1.6, -3, 0.55]];
    return list.map(([side, inset, y, z, size]) => ({ at: [side * (edge(z, distance) - inset), y, z] as [number, number, number], size }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [portrait, distance, edge(0, distance)]);

  return (
    <>
      <mesh geometry={land} material={landMat} raycast={() => null} />
      <Debris geo={shapes[0]} mat={stoneMat} calm={calm} />
      {rocks.map((r, i) => <LooseRock key={i} {...r} seed={i * 3 + 2} geo={shapes[i % 3]} mat={rockMat} jolt={jolt} calm={calm} />)}
    </>
  );
};

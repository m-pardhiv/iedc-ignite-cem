import { useEffect, useMemo, useRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useIgno } from "./useIgno";
import { haloTexture } from "./models";
import { seeded } from "./world/rock";

/**
 * The picture for the fest on the events screen: Igno on a lit stage in front of a crowd.
 * Dev only. Open /igno-studio?shot=fest, save the canvas, and finish it with scripts/fest-poster.py.
 */
const screenArt = (big: boolean) => {
  const c = document.createElement("canvas");
  c.width = 1200; c.height = big ? 660 : 900;
  const g = c.getContext("2d")!, { width: w, height: h } = c, x = w / 2, y = big ? h * 0.8 : h * 1.05;
  const bg = g.createRadialGradient(x, y, 10, x, y, w * 0.78);
  bg.addColorStop(0, "#BDF3F0"); bg.addColorStop(0.16, "#46BFCD"); bg.addColorStop(0.5, "#11708A"); bg.addColorStop(1, "#04303E");
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  const rays = 34;
  for (let i = 0; i < rays; i++) {
    const a = Math.PI + (i / rays) * Math.PI + 0.02, b = a + (Math.PI / rays) * 0.42;
    const f = g.createRadialGradient(x, y, 60, x, y, w * 0.72);
    f.addColorStop(0, "rgba(255,206,130,.6)"); f.addColorStop(1, "rgba(255,122,47,0)");
    g.fillStyle = f;
    g.beginPath(); g.moveTo(x, y); g.arc(x, y, w, a, b); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

/** Soft-edged light, bright at the lamp and gone before the far end. */
const beamTexture = () => {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 512;
  const g = c.getContext("2d")!, px = g.createImageData(128, 512);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 128; x++) {
    const v = y / 511, half = 0.05 + v * 0.42, d = Math.abs(x / 127 - 0.5) / half;
    const k = Math.exp(-d * d * 2.6) * (1 - v) ** 1.25 * (0.28 + 0.12 / half);
    px.data.set([255, 255, 255, Math.min(255, k * 255)], (y * 128 + x) * 4);
  }
  g.putImageData(px, 0, 0);
  return new THREE.CanvasTexture(c);
};
const Beam = ({ at, lean, color, length = 11, power = 0.7, map }: { at: THREE.Vector3Tuple; lean: number; color: string; length?: number; power?: number; map: THREE.Texture }) => (
  <group position={at} rotation-z={lean}>
    <mesh position={[0, -length / 2, 0]}><planeGeometry args={[length * 0.42, length]} /><meshBasicMaterial map={map} color={color} transparent opacity={power} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} /></mesh>
  </group>
);

const Crowd = () => {
  const bodies = useRef<THREE.InstancedMesh>(null), heads = useRef<THREE.InstancedMesh>(null), arms = useRef<THREE.InstancedMesh>(null), phones = useRef<THREE.InstancedMesh>(null);
  const N = 420;
  useEffect(() => {
    const r = seeded(2027), o = new THREE.Object3D();
    let arm = 0, phone = 0;
    for (let i = 0; i < N; i++) {
      const row = Math.floor(i / 30), x = ((i % 30) - 14.5) * 0.92 + (row % 2) * 0.46 + (r() - 0.5) * 0.4, z = 4.2 + row * 0.8 + (r() - 0.5) * 0.3, y = -1.02 + row * 0.01 + r() * 0.34, s = 0.9 + r() * 0.2;
      o.rotation.set(0, 0, (r() - 0.5) * 0.14);
      o.scale.setScalar(s);
      o.position.set(x, y, z); o.updateMatrix(); bodies.current!.setMatrixAt(i, o.matrix);
      o.position.set(x, y + 0.86 * s, z); o.updateMatrix(); heads.current!.setMatrixAt(i, o.matrix);
      if (r() < 0.36) for (const k of r() < 0.5 ? [1, -1] : [1]) {
        const lean = -k * (0.12 + r() * 0.3);
        o.position.set(x + k * 0.36, y + 1.08 * s, z); o.rotation.set(0, 0, lean); o.updateMatrix(); arms.current!.setMatrixAt(arm++, o.matrix);
        if (r() < 0.3) { o.position.set(x + k * 0.36 - Math.sin(lean) * 0.6, y + 1.08 * s + 0.66, z); o.updateMatrix(); phones.current!.setMatrixAt(phone++, o.matrix); }
      }
    }
    arms.current!.count = arm; phones.current!.count = phone;
    for (const m of [bodies, heads, arms, phones]) m.current!.instanceMatrix.needsUpdate = true;
  }, []);
  const dark = <meshStandardMaterial color="#0C2A34" roughness={0.55} fog={false} />;
  return (
    <>
      <instancedMesh ref={bodies} args={[undefined, undefined, N]} frustumCulled={false}><capsuleGeometry args={[0.36, 0.7, 6, 14]} />{dark}</instancedMesh>
      <instancedMesh ref={heads} args={[undefined, undefined, N]} frustumCulled={false}><sphereGeometry args={[0.235, 18, 14]} />{dark}</instancedMesh>
      <instancedMesh ref={arms} args={[undefined, undefined, N * 2]} frustumCulled={false}><capsuleGeometry args={[0.075, 0.95, 4, 10]} />{dark}</instancedMesh>
      <instancedMesh ref={phones} args={[undefined, undefined, N]} frustumCulled={false}><boxGeometry args={[0.13, 0.22, 0.03]} /><meshBasicMaterial color="#DDF6F7" toneMapped={false} /></instancedMesh>
    </>
  );
};

const Sparks = () => {
  const ref = useRef<THREE.InstancedMesh>(null), N = 900;
  useEffect(() => {
    const r = seeded(77), o = new THREE.Object3D();
    for (let i = 0; i < N; i++) {
      const jet = [-1.6, 8.2][i % 2], t = r() ** 0.8, a = (r() + r() - 1) * 0.9, up = 4.2 + r() * 4.4;
      o.position.set(jet + a * t * 3, 1.1 + t * up - t * t * 4.2, 1.6 + (r() - 0.5) * t * 2);
      o.rotation.set(0, 0, Math.atan2(up - t * 8.4, a * 3) - Math.PI / 2);
      o.scale.set(1, 4.5, 1).multiplyScalar((1 - t * 0.65) * 0.02);
      o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
  }, []);
  return <instancedMesh ref={ref} args={[undefined, undefined, N]} frustumCulled={false}><icosahedronGeometry args={[1, 0]} /><meshBasicMaterial color="#FFB45C" toneMapped={false} /></instancedMesh>;
};

const Set = () => {
  const rig = useIgno(), { camera } = useThree();
  const [main, wing, beam] = useMemo(() => [screenArt(true), screenArt(false), beamTexture()], []);
  useEffect(() => {
    camera.position.set(0.7, 2.6, 17.5);
    camera.lookAt(0.7, 3.2, 0);
    Object.assign(rig.pose, { armsUp: 1, squash: 1.05, turn: -0.12 });
    rig.shadow.visible = false;
    for (let i = 0; i < 60; i++) rig.update(0.03);
  }, [camera, rig]);
  return (
    <>
      <color attach="background" args={["#03141A"]} />
      <fog attach="fog" args={["#052029", 16, 44]} />
      <ambientLight intensity={0.25} color="#8FD3DD" />
      <spotLight position={[3.3, 11, 9]} target-position={[3.3, 2, 0]} angle={0.3} penumbra={0.7} intensity={420} color="#FFE3BF" />
      <pointLight position={[-1.6, 3, 2.4]} intensity={60} color="#FF7A2F" distance={13} />
      <pointLight position={[8.2, 3, 2.4]} intensity={60} color="#FF7A2F" distance={13} />
      <pointLight position={[3.3, 4, -2.6]} intensity={90} color="#7FE3EE" distance={12} />

      <mesh position={[3.3, 0.35, -2]}><boxGeometry args={[25, 1.3, 8]} /><meshStandardMaterial color="#0C303B" roughness={0.35} metalness={0.3} /></mesh>
      <mesh position={[3.3, 0.93, 2.02]}><boxGeometry args={[25, 0.07, 0.05]} /><meshBasicMaterial color="#FF9A45" toneMapped={false} /></mesh>
      {([[3.3, 5.05, 8.6, 4.7, main, 0], [-4.4, 4.7, 5, 3.9, wing, 0.32], [11, 4.7, 5, 3.9, wing, -0.32]] as const).map(([x, y, w, h, map, turn], i) => (
        <group key={i} position={[x, y, -4.4 + (i ? 0.7 : 0)]} rotation-y={turn}>
          <mesh position={[0, 0, -0.1]}><boxGeometry args={[w + 0.24, h + 0.24, 0.16]} /><meshStandardMaterial color="#04161C" /></mesh>
          <mesh><planeGeometry args={[w, h]} /><meshBasicMaterial map={map} toneMapped={false} fog={false} /></mesh>
        </group>
      ))}
      {[8.7, 9.5].map((y) => <mesh key={y} position={[3.3, y, -1]}><boxGeometry args={[28, 0.09, 0.09]} /><meshStandardMaterial color="#17404C" /></mesh>)}
      {Array.from({ length: 12 }, (_, i) => {
        const x = -8 + i * 2.05;
        return (
          <group key={i}>
            <Beam map={beam} at={[x, 8.6, -2.6]} lean={Math.sin(i * 2.4) * 0.5} color={i % 3 === 1 ? "#FFA35C" : "#58D3E2"} />
            <Beam map={beam} at={[x, 1, -3]} lean={Math.PI + (i - 5.5) * 0.1} color={i % 2 ? "#3FBFD0" : "#FF9A4D"} length={9} power={0.42} />
            <sprite position={[x, 8.6, -2.4]} scale={1.1}><spriteMaterial map={haloTexture()} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} /></sprite>
          </group>
        );
      })}
      <hemisphereLight args={["#5FD0DF", "#FF8A3A", 0.9]} />
      <primitive object={rig.object} position={[3.3, 1, 0.5]} scale={0.94} />
      <Sparks />
      <Crowd />
    </>
  );
};

const FestPoster = () => (
  <div style={{ width: 1600, height: 800 }}>
    <Canvas dpr={1} gl={{ antialias: true, toneMapping: THREE.NeutralToneMapping, preserveDrawingBuffer: true }} camera={{ fov: 30, near: 0.5, far: 80 }}><Set /></Canvas>
  </div>
);

export default FestPoster;

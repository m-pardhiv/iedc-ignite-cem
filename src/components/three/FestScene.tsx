import { useEffect, useLayoutEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { gsap } from "gsap";
import { useIgno } from "./useIgno";
import { Embers, Glow, StageCanvas, useHandling, usePointer } from "./stage";

const RING = { y: 3.2, z: -2.4, r: 3 };
const START = -17;

/** Hoop of solid little flames, cut from the same shapes as Igno's own. */
const FireRing = ({ lit }: { lit: { v: number } }) => {
  const outer = useRef<THREE.InstancedMesh>(null), inner = useRef<THREE.InstancedMesh>(null);
  const light = useRef<THREE.PointLight>(null);
  const N = 58;
  const geo = useMemo(() => new THREE.LatheGeometry(
    new THREE.SplineCurve([[0.001, -0.12], [0.17, 0.02], [0.2, 0.2], [0.11, 0.5], [0.001, 0.86]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(18), 12
  ), []);
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    for (let i = 0; i < N; i++) {
      const k = i / N, a = k * Math.PI * 2 - Math.PI / 2;
      const on = THREE.MathUtils.smoothstep(lit.v * 1.15 - Math.abs(k > 0.5 ? 1 - k : k) * 2, 0, 0.14);
      const lick = 0.8 + 0.28 * Math.sin(t * 7 + i * 2.4) + 0.16 * Math.sin(t * 11.3 + i * 5.1);
      // Flames lean outwards and rise.
      const dx = Math.cos(a) * 0.75, dy = Math.sin(a) * 0.55 + 0.75;
      o.rotation.set(0, 0, Math.atan2(dy, dx) - Math.PI / 2 + Math.sin(t * 5 + i) * 0.12);
      [outer, inner].forEach((ref, j) => {
        const s = on * (j ? 0.62 : 1) * (0.85 + (i % 3) * 0.16);
        o.position.set(Math.cos(a) * RING.r, RING.y + Math.sin(a) * RING.r, RING.z + j * 0.14);
        o.scale.set(s, s * lick, s);
        o.updateMatrix();
        ref.current!.setMatrixAt(i, o.matrix);
      });
    }
    outer.current!.instanceMatrix.needsUpdate = inner.current!.instanceMatrix.needsUpdate = true;
    if (light.current) light.current.intensity = lit.v * (6 + Math.sin(t * 9));
  });
  return (
    <>
      <mesh position={[0, RING.y, RING.z]}><torusGeometry args={[RING.r, 0.11, 16, 120]} /><meshStandardMaterial color="#17505F" roughness={0.4} /></mesh>
      <instancedMesh ref={outer} args={[geo, undefined, N]} frustumCulled={false}><meshBasicMaterial color="#F0452E" toneMapped={false} /></instancedMesh>
      <instancedMesh ref={inner} args={[geo, undefined, N]} frustumCulled={false}><meshBasicMaterial color="#FFB347" toneMapped={false} /></instancedMesh>
      <pointLight ref={light} position={[0, 3.4, RING.z - 0.6]} color="#FF8A3D" distance={11} decay={1.7} />
    </>
  );
};

const Act = ({ intro }: { intro: boolean }) => {
  const rig = useIgno();
  const { camera, size } = useThree();
  const actor = useRef<THREE.Group>(null), shock = useRef<THREE.Mesh>(null);
  const runner = useMemo(() => ({ y: 0.5, z: 0 }), []);
  const lit = useMemo(() => ({ v: 1 }), []);
  const burst = useMemo(() => ({ v: 0 }), []);
  const wave = useMemo(() => ({ v: 1 }), []);
  const settled: MutableRefObject<boolean> = useRef(!intro);
  const pointer = usePointer(), drift = useRef(new THREE.Vector2());
  const show = useRef<gsap.core.Timeline>(), drawn = useRef(0);
  // The floor dissolves into the dark, so there is no horizon line.
  const fade = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d")!, r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    r.addColorStop(0, "#fff");
    r.addColorStop(0.35, "#999");
    r.addColorStop(1, "#000");
    g.fillStyle = r;
    g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }, []);
  const press = useHandling(rig, settled);
  const view = useMemo(() => ({ x: 0, y: 0, z: 18 }), []);

  // Wide screens leave the left half free for the title.
  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / size.height, wide = aspect > 1.15;
    const h = 2 * Math.tan(THREE.MathUtils.degToRad(15));
    view.z = wide ? 19.5 : Math.max(17.5, 8.8 / (h * aspect));
    view.x = wide ? -0.235 * h * view.z * Math.min(aspect, 1.8) : 0;
    view.y = wide ? 3.1 : 3.75;
    cam.updateProjectionMatrix();
  }, [camera, size, view]);

  useEffect(() => {
    const p = rig.pose;
    if (!intro) return;
    Object.assign(runner, { y: 0, z: START });
    Object.assign(p, { run: 1, flip: 0, squash: 1, armsUp: 0, wave: 0, shock: 0 });
    lit.v = 0;
    const t = (show.current = gsap.timeline({ paused: true, defaults: { immediateRender: false }, onComplete: () => { settled.current = true; } }));
    t.to(lit, { v: 1, duration: 0.9, ease: "power2.inOut" })
      .to(runner, { z: -6.4, duration: 1.05, ease: "power1.in" }, 0.35)
      // Through the hoop, one somersault, down on the podium.
      .to(p, { squash: 0.8, duration: 0.08 })
      .to(p, { run: 0, squash: 1.08, armsUp: 1, duration: 0.18 })
      .to(runner, { z: 0, duration: 0.95, ease: "none" }, "<")
      .to(runner, { y: 1.35, duration: 0.45, ease: "power2.out" }, "<")
      .to(runner, { y: 0.5, duration: 0.5, ease: "power2.in" }, "<0.45")
      .to(p, { turn: Math.PI * 2, duration: 0.6, ease: "power2.inOut" }, "<-0.1")
      .set(p, { turn: 0 }, ">")
      .to(p, { squash: 0.7, armsUp: 0, duration: 0.08 })
      .fromTo(burst, { v: 0.001 }, { v: 1, duration: 1.6, ease: "power1.out" }, "<")
      .fromTo(wave, { v: 0 }, { v: 1, duration: 1, ease: "power2.out" }, "<")
      .to(p, { squash: 1, duration: 0.7, ease: "elastic.out(1, 0.4)" }, "<0.06")
      .to(p, { wave: 1, duration: 0.25, ease: "back.out(2)" }, "<0.45")
      .to(p, { wave: 0, duration: 0.3 }, "+=1.1");
    return () => { t.kill(); };
  }, [rig, intro, runner, lit, burst, wave]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    // The first frames are slow, so the show waits for them.
    if (++drawn.current === 12) show.current?.play();
    drift.current.lerp(pointer.current, 1 - Math.exp(-dt * 3));
    rig.look.copy(pointer.current);
    rig.update(dt);
    actor.current?.position.set(0, runner.y, runner.z);
    camera.position.set(view.x + drift.current.x * 0.9, view.y + 1 + drift.current.y * 0.35, view.z);
    camera.lookAt(view.x, view.y - 0.25, 0);
    if (shock.current) {
      shock.current.visible = wave.v < 1;
      shock.current.scale.setScalar(2 + wave.v * 6);
      (shock.current.material as THREE.MeshBasicMaterial).opacity = (1 - wave.v) * 0.8;
    }
  });

  return (
    <>
      <group ref={actor}><group {...press}><primitive object={rig.object} /></group></group>
      <FireRing lit={lit} />
      <mesh position={[0, 0.2, 0]} receiveShadow castShadow><cylinderGeometry args={[1.85, 2, 0.5, 72]} /><meshPhysicalMaterial color="#E9EFED" roughness={0.38} clearcoat={0.5} /></mesh>
      <mesh position={[0, 0.02, 0]} rotation-x={Math.PI / 2}><torusGeometry args={[2.06, 0.035, 12, 96]} /><meshBasicMaterial color="#FFB347" toneMapped={false} /></mesh>
      <mesh ref={shock} position={[0, 0.02, 0]} rotation-x={-Math.PI / 2} visible={false}><ringGeometry args={[0.95, 1, 80]} /><meshBasicMaterial color="#FFB347" transparent depthWrite={false} toneMapped={false} /></mesh>
      <mesh position={[0, -0.05, -1]} rotation-x={-Math.PI / 2} receiveShadow><circleGeometry args={[13, 64]} /><meshStandardMaterial color="#17505F" roughness={0.8} envMapIntensity={0.5} alphaMap={fade} transparent depthWrite={false} /></mesh>
      <Embers burst={burst} />
      <Glow />
    </>
  );
};

/** Fest page opener: Igno runs in, leaps through a burning hoop and lands in front of it. */
const FestScene = ({ active, intro }: { active: boolean; intro: boolean }) => (
  <StageCanvas active={active}>
    <fog attach="fog" args={["#06212A", 22, 46]} />
    <Act intro={intro} />
  </StageCanvas>
);

export default FestScene;

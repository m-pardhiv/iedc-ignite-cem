import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { gsap } from "gsap";
import { Gears, Rings, Rocket, Steps } from "./models";
import Studio from "./Studio";
import { Podium } from "./stage";

const COUNT = 4, STEP = (Math.PI * 2) / COUNT, RADIUS = 2.5;

interface Props {
  current: number;
  onPick: (index: number) => void;
}

const Turntable = ({ current, onPick }: Props) => {
  const { camera, size, gl } = useThree();
  const table = useRef<THREE.Group>(null);
  const items = useRef<(THREE.Group | null)[]>([]);
  const angle = useMemo(() => ({ v: 0 }), []);
  const thrust = useMemo(() => ({ v: 0 }), []), apart = useMemo(() => ({ v: 0 }), []), spin = useMemo(() => ({ v: 0 }), []), wave = useMemo(() => ({ v: 0 }), []);
  const dragging: MutableRefObject<boolean> = useRef(false);
  const latest = useRef({ current, onPick });
  latest.current = { current, onPick };

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(0, 3.5, Math.max(11.5, 9.4 / (size.width / size.height)));
    cam.lookAt(0, 0.55, 0);
    cam.updateProjectionMatrix();
  }, [camera, size]);

  // Shortest way round to the chosen one, which then does its trick.
  useEffect(() => {
    const target = -current * STEP;
    const near = target + Math.round((angle.v - target) / (Math.PI * 2)) * Math.PI * 2;
    gsap.to(angle, { v: near, duration: 1.1, ease: "power3.out", overwrite: true });
    const show = [thrust, wave, apart, spin][current];
    if (current === 3) gsap.to(show, { v: "+=3.1", duration: 1.6, ease: "power2.inOut", overwrite: true });
    else gsap.fromTo(show, { v: 0 }, { v: 1, duration: 0.55, ease: "power2.out", yoyo: true, repeat: 1, repeatDelay: 0.25, delay: 0.25, overwrite: true });
  }, [current, angle, thrust, wave, apart, spin]);

  // Drag anywhere on the stage to turn the table by hand.
  useEffect(() => {
    const el = gl.domElement;
    let from: { x: number; angle: number } | null = null;
    const down = (e: PointerEvent) => { from = { x: e.clientX, angle: angle.v }; dragging.current = false; };
    const move = (e: PointerEvent) => {
      if (!from) return;
      const dx = e.clientX - from.x;
      if (Math.abs(dx) > 6 && !dragging.current) { dragging.current = true; gsap.killTweensOf(angle); }
      if (dragging.current) angle.v = from.angle + dx * 0.0085;
    };
    const up = () => {
      if (from && dragging.current) {
        const i = ((Math.round(-angle.v / STEP) % COUNT) + COUNT) % COUNT;
        if (i === latest.current.current) gsap.to(angle, { v: Math.round(angle.v / STEP) * STEP, duration: 0.8, ease: "power3.out" });
        else latest.current.onPick(i);
      }
      from = null;
      window.setTimeout(() => { dragging.current = false; });
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      delete document.body.dataset.cursor;
    };
  }, [gl, angle]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    table.current!.rotation.y = angle.v;
    items.current.forEach((g, i) => {
      if (!g) return;
      const facing = (Math.cos(angle.v + i * STEP) + 1) / 2; // 1 = at the front
      const k = facing * facing;
      g.position.y = 1.32 + k * 0.35 + Math.sin(t * 0.9 + i * 1.7) * 0.06;
      g.scale.setScalar(0.62 + k * 0.42);
      g.rotation.y = -(angle.v + i * STEP) + Math.sin(t * 0.5 + i) * 0.22; // always faces the viewer
    });
  });

  return (
    <>
      <Podium position={[0, -0.32, 0]} radius={3.75} lit />
      <group ref={table}>
        {[<Rocket key="r" thrust={thrust} />, <Steps key="s" wave={wave} />, <Rings key="c" apart={apart} />, <Gears key="g" spin={spin} />].map((shape, i) => (
          <group key={i} position={[Math.sin(i * STEP) * RADIUS, 0, Math.cos(i * STEP) * RADIUS]}>
            <group
              ref={(g) => { items.current[i] = g; }}
              onClick={(e) => { e.stopPropagation(); if (!dragging.current) onPick(i); }}
              onPointerOver={() => { document.body.dataset.cursor = "grab"; }}
              onPointerOut={() => { delete document.body.dataset.cursor; }}
            >
              {shape}
            </group>
            <mesh position={[0, -0.12, 0]} receiveShadow><cylinderGeometry args={[0.95, 0.98, 0.1, 56]} /><meshPhysicalMaterial color="#23788B" roughness={0.45} clearcoat={0.4} /></mesh>
          </group>
        ))}
      </group>
    </>
  );
};

/** The four programs on a turntable. */
const ProgramsScene = ({ active, ...props }: Props & { active: boolean }) => {
  const [ready, setReady] = useState(false);
  return (
    <Canvas
      shadows="soft"
      dpr={[1, 1.75]}
      frameloop={active ? "always" : "never"}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping }}
      camera={{ fov: 32, near: 0.5, far: 60 }}
      style={{ touchAction: "pan-y", opacity: ready ? 1 : 0, transition: "opacity .6s" }}
      onCreated={() => setReady(true)}
      aria-hidden="true"
    >
      <Studio />
      <Turntable {...props} />
    </Canvas>
  );
};

export default ProgramsScene;

import { useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { gsap } from "gsap";
import { Bulb, Rings, Rocket } from "./models";
import Studio from "./Studio";
import { Draw, useSharpness } from "./pace";
import { Podium, usePointer, Warm } from "./stage";

export type ShapeHandle = (index: number) => void;

interface Props {
  handle: MutableRefObject<ShapeHandle | null>;
  /** Which podium is lit. */
  current: number;
  onPick: (index: number) => void;
  /** Tells the page where the top of the middle podium is, in pixels below the centre, how big a rocket fits it, and how far in from the side the first podium starts. */
  onFit: (foot: number, unit: number, inset: number) => void;
  /** False when the page's own rocket lands on the middle podium instead. */
  rocket: boolean;
}

const Floating = ({ index, kick, children }: { index: number; kick: { turn: number; y: number }; children: ReactNode }) => {
  const ref = useRef<THREE.Group>(null);
  const pointer = usePointer();
  const ease = useRef(new THREE.Vector2());
  useFrame(({ clock }, dt) => {
    ease.current.lerp(pointer.current, 1 - Math.exp(-dt * 4));
    const t = clock.elapsedTime + index * 1.7;
    ref.current!.position.y = Math.sin(t * 0.9) * 0.08 + kick.y;
    ref.current!.rotation.set(-ease.current.y * 0.2 + 0.06, ease.current.x * 0.5 + Math.sin(t * 0.5) * 0.18 + kick.turn, 0);
  });
  return <group ref={ref}>{children}</group>;
};

const Set = ({ handle, current, onPick, onFit, rocket: standing }: Props) => {
  const kicks = useMemo(() => [0, 1, 2].map(() => ({ turn: 0, y: 0 })), []);
  const power = useMemo(() => ({ v: 0 }), []), thrust = useMemo(() => ({ v: 0 }), []), apart = useMemo(() => ({ v: 0 }), []);
  const { size, camera } = useThree();
  // One column per shape, so each stands right above its label.
  useEffect(() => {
    const cam = camera as THREE.OrthographicCamera;
    cam.zoom = Math.min(size.width / 8.8, size.height / 5.1);
    cam.updateProjectionMatrix();
    cam.lookAt(0, -0.05, 0);
    // The podium's top is 1.68 below what the camera looks at, seen from 12 degrees above.
    const column = size.width / 3;
    // 1.264 is the podium with its ring.
    onFit(1.641 * cam.zoom, 0.9 * cam.zoom, size.width / 2 - column - 1.264 * cam.zoom);
  }, [camera, size, onFit]);

  useEffect(() => {
    const [bulb, rocket, rings] = kicks;
    handle.current = (i) => {
      gsap.killTweensOf([power, thrust, apart, bulb, rocket, rings]);
      // The bulb stays on for as long as it is the chosen one.
      gsap.to(power, { v: i === 0 ? 1 : 0, duration: i === 0 ? 0.9 : 0.5, ease: i === 0 ? "bounce.out" : "power2.out" });
      if (i !== 1) gsap.to(rocket, { y: 0, duration: 0.6, ease: "power3.out" });
      if (i !== 1) gsap.to(thrust, { v: 0, duration: 0.3 });
      if (i !== 2) gsap.to(apart, { v: 0, duration: 0.5, ease: "power3.out" });
      if (i === 0) gsap.timeline().to(bulb, { y: 0.3, duration: 0.3, ease: "power2.out" }).to(bulb, { y: 0, duration: 0.7, ease: "power2.inOut" });
      if (i === 1)
        // Off the top of the stage, then back down on its flame.
        gsap.timeline()
          .to(thrust, { v: 1, duration: 0.35 })
          .to(rocket, { y: 6.5, duration: 0.95, ease: "power2.in" }, 0.2)
          .set(rocket, { turn: 0 })
          .to(rocket, { y: 0, duration: 1.5, ease: "power3.out" }, "+=0.15")
          .to(rocket, { turn: Math.PI * 2, duration: 1.5, ease: "power2.out" }, "<")
          .to(thrust, { v: 0, duration: 0.5 }, "<0.9")
          .set(rocket, { turn: 0 });
      if (i === 2)
        gsap.timeline()
          .to(apart, { v: 1, duration: 0.45, ease: "power3.out" })
          .to(rings, { turn: Math.PI * 2, duration: 1.3, ease: "power2.inOut" }, 0)
          .to(apart, { v: 0, duration: 0.7, ease: "back.out(1.6)" }, 0.6)
          .set(rings, { turn: 0 });
    };
    return () => gsap.killTweensOf([power, thrust, apart, bulb, rocket, rings]);
  }, [handle, kicks, power, thrust, apart]);

  const column = size.width / camera.zoom / 3 || 3;
  return (
    <>
      {[<Bulb key="b" power={power} />, standing ? <Rocket key="r" thrust={thrust} /> : <mesh key="r"><cylinderGeometry args={[0.8, 0.8, 2.6, 12]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>, <Rings key="c" apart={apart} />].map((shape, i) => (
        <group key={i} position={[(i - 1) * column, 0, 0]}>
          <group
            position={[0, 0.42, 0]}
            onPointerDown={() => onPick(i)}
            onPointerOver={() => { document.body.dataset.cursor = "grab"; }}
            onPointerOut={() => { delete document.body.dataset.cursor; }}
          >
            <Floating index={i} kick={kicks[i]}>{shape}</Floating>
          </group>
          <Podium position={[0, -1.9, 0]} radius={1.12} lit={current === i} />
        </group>
      ))}
    </>
  );
};

/** Bulb, rocket and linked rings on lit podiums: innovation, entrepreneurship, community. */
const ShapesScene = ({ active, ...props }: Props & { active: boolean }) => {
  const [ready, setReady] = useState(false);
  const dpr = useSharpness(innerWidth < 768 ? 1.5 : 1.75, active);
  return (
    <Canvas
      orthographic
      shadows="soft"
      dpr={dpr}
      resize={{ scroll: false }}
      frameloop="never"
      gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping }}
      camera={{ position: [0, 3, 14], zoom: 70, near: 0.1, far: 60 }}
      style={{ touchAction: "pan-y", opacity: ready ? 1 : 0, transition: "opacity .6s" }}
      onCreated={() => setReady(true)}
      aria-hidden="true"
    >
      <Studio />
      <Set {...props} />
      <Warm active={active} />
      <Draw on={active} />
    </Canvas>
  );
};

export default ShapesScene;

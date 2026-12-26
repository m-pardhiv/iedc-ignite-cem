import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { gsap } from "gsap";
import { IGNO_MODEL, IgnoLoader } from "@/components/three/ignoModel";
import { IgnoRig } from "@/components/three/ignoRig";
import { Costume } from "./costume";
import { free, useSpace } from "./space";

export interface LordHandle {
  /** The end of the chain has been reached: he wakes on his throne. */
  wake: () => void;
}
interface Place { x: number; y: number; z: number; scale: number }

/** Igno, dressed for doomsday. He comes down out of the sky at the top of the page, and is waiting on his throne at the end of it. */
export const Lord = ({ stand, seat, intro, start, ground, handle }: {
  stand: Place; seat?: Place; intro: boolean;
  /** True once the page can be seen. */
  start: boolean;
  ground: { open: { v: number }; heat: { v: number }; burst: { v: number }; sun: { v: number }; wave: { v: number } };
  handle: MutableRefObject<LordHandle | null>;
}) => {
  const model = useLoader(IgnoLoader, IGNO_MODEL);
  const { rig, dress } = useMemo(() => { const rig = new IgnoRig(model); return { rig, dress: new Costume(rig, model) }; }, [model]);
  const { shake, jolt, calm } = useSpace();
  const group = useRef<THREE.Group>(null), at = useRef<"stand" | "seat">("stand"), busy = useRef(intro), act = useRef<gsap.core.Timeline>();
  const fall = useMemo(() => ({ y: intro ? 9.5 : 0, z: 0 }), [intro]);

  const land = (hard: boolean) => {
    jolt.v++;
    gsap.fromTo(shake, { v: hard ? 1 : 0.4 }, { v: 0, duration: 0.9, ease: "power2.out" });
  };

  // He comes down slowly, sure of himself, and the ground breaks when he touches it.
  useEffect(() => {
    const { pose: p } = rig, { pose: d } = dress;
    if (!intro) { Object.assign(ground.open, { v: 1 }); ground.heat.v = 0.6; ground.sun.v = 1; return; }
    if (!start) return;
    Object.assign(p, { armsUp: 0.28, squash: 1, lift: 0 });
    Object.assign(d, { lift: 0.75, wind: 1, eyes: 0, furnace: 0 });
    const t = gsap.timeline({ onComplete: () => { busy.current = false; } });
    t.to(ground.sun, { v: 1, duration: 1.5, ease: "power2.out" }, 0)
      .to(fall, { y: 1.1, duration: 1.5, ease: "power2.out" }, 0.25)
      .to(d, { eyes: 1, furnace: 1.2, duration: 0.35 }, 1.35)
      .to(fall, { y: 0, duration: 0.2, ease: "power3.in" }, 1.85)
      .to(p, { squash: 0.88, duration: 0.07 }, 2.03)
      .call(() => land(true), undefined, 2.05)
      .to(ground.open, { v: 1, duration: 0.9, ease: "power3.out" }, 2.05)
      .to(ground.heat, { v: 1.3, duration: 0.15 }, 2.05)
      .fromTo(ground.burst, { v: 0.001 }, { v: 1, duration: 1.5, ease: "power1.out", immediateRender: false }, 2.05)
      .fromTo(ground.wave, { v: 0 }, { v: 1, duration: 1.2, ease: "power2.out", immediateRender: false }, 2.05)
      .to(p, { squash: 1, armsUp: 0, duration: 0.7, ease: "power3.out" }, 2.1)
      .to(d, { lift: 0, wind: 0.25, duration: 1.3, ease: "power2.out" }, 2.05)
      .to(ground.heat, { v: 0.6, duration: 1.8 }, 2.5)
      .to(d, { eyes: 0.3, furnace: 0.45, duration: 1.2 }, 2.9);
    return () => { t.kill(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start, intro, rig, dress]);

  /** The mask comes off by itself and hangs in the air beside him, and there is the Igno we know. Then it goes back. */
  const unmask = (move: "wave" | "hop") => {
    const { pose: d } = dress;
    busy.current = true;
    act.current?.kill();
    act.current = gsap.timeline({ onComplete: () => { busy.current = false; } })
      .to(d, { eyes: 1, furnace: 1.3, duration: 0.18 })
      .to(d, { off: 1, duration: 0.75, ease: "power2.inOut" })
      .to(d, { eyes: 0.1, duration: 0.3 }, "<")
      .call(() => { if (at.current === "stand") rig.play(move); else gsap.timeline().to(rig.pose, { wave: 1, duration: 0.25, ease: "power2.out" }).to(rig.pose, { wave: 0, duration: 0.3 }, "+=1.4"); }, undefined, "<0.35")
      .to(d, { off: 0, duration: 0.6, ease: "power2.in" }, "+=1.9")
      .to(d, { eyes: 1, duration: 0.12 })
      .call(() => land(false))
      .to(rig.pose, { squash: 0.95, duration: 0.07 }, "<")
      .to(rig.pose, { squash: 1, duration: 0.45, ease: "power2.out" })
      .to(d, { eyes: 0.3, furnace: 0.45, duration: 1 }, "<");
  };

  handle.current = {
    wake: () => {
      if (at.current !== "seat" || busy.current || calm) return;
      gsap.fromTo(ground.burst, { v: 0.001 }, { v: 1, duration: 1.4, ease: "power1.out" });
      land(true);
      unmask("wave");
    },
  };

  const turning = useRef<{ x: number; turn: number } | null>(null);
  useEffect(() => {
    const move = (e: PointerEvent) => { if (turning.current) rig.pose.turn = turning.current.turn + (e.clientX - turning.current.x) * 0.012; };
    const up = (e: PointerEvent) => {
      const from = turning.current;
      if (!from) return;
      turning.current = null;
      if (Math.abs(e.clientX - from.x) > 6) gsap.to(rig.pose, { turn: Math.round(rig.pose.turn / (Math.PI * 2)) * Math.PI * 2, duration: 0.8, ease: "power3.out" });
      else if (!busy.current) unmask("wave");
    };
    const drop = () => { turning.current = null; gsap.to(rig.pose, { turn: 0, duration: 0.6 }); };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", drop);
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", drop); delete document.body.dataset.cursor; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rig, dress]);

  useFrame(({ camera, pointer }, delta) => {
    const dt = Math.min(delta, 0.05), g = group.current!;
    const place = seat && camera.position.y < (stand.y + seat.y) / 2 ? "seat" : "stand";
    if (place !== at.current) {
      // He moves while neither place can be seen.
      act.current?.kill();
      rig.stop();
      at.current = place;
      if (place === "seat") { gsap.killTweensOf(fall); fall.y = 0; Object.assign(ground.open, { v: 1 }); ground.sun.v = 1; ground.wave.v = 1; ground.heat.v = 0.6; }
      Object.assign(dress.pose, { off: 0, lift: 0, wind: 0.2, eyes: 0.35, furnace: 0.5 });
      Object.assign(rig.pose, { sit: place === "seat" ? 1 : 0, wave: 0, armsUp: 0, y: 0, flip: 0, roll: 0, turn: 0, squash: 1, shock: 0 });
      busy.current = false;
    }
    const p = place === "seat" && seat ? seat : stand;
    g.visible = Math.abs(camera.position.y - p.y) < 13;
    if (!g.visible) return;
    g.position.set(p.x, p.y + fall.y, p.z);
    g.scale.setScalar(p.scale);
    rig.look.set(calm ? 0 : pointer.x, calm ? 0 : pointer.y);
    rig.update(calm ? 0.001 : dt);
    dress.update(calm ? 0.001 : dt);
    rig.shadow.visible = place === "stand";
  });

  return (
    <group ref={group}>
      <primitive object={rig.object} />
      <mesh visible={false} position={[0, 2.3, 0]}
        onPointerOver={(e) => { if (free(e)) document.body.dataset.cursor = "grab"; }}
        onPointerOut={() => { delete document.body.dataset.cursor; }}
        onPointerDown={(e) => { if (free(e)) { e.stopPropagation(); turning.current = { x: e.clientX, turn: rig.pose.turn }; } }}>
        <sphereGeometry args={[2.1, 10, 8]} />
      </mesh>
    </group>
  );
};

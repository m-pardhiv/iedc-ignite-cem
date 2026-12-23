import { useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { NeutralToneMapping } from "three";
import Studio from "@/components/three/Studio";
import FestPoster from "@/components/three/FestPoster";
import { useIgno } from "@/components/three/useIgno";

/**
 * Dev-only page for making still images of Igno on a transparent background:
 * /igno-studio?pose=run&turn=0.5&phase=1.2
 * and the fest picture: /igno-studio?shot=fest
 */
const q = new URLSearchParams(window.location.search);
const num = (k: string, d = 0) => Number(q.get(k) ?? d);

const Model = () => {
  const rig = useIgno();
  useEffect(() => {
    rig.shadow.visible = false;
    const pose = q.get("pose");
    if (pose === "run") rig.pose.run = 1;
    if (pose === "wave") rig.pose.wave = 1;
    if (pose === "jump") Object.assign(rig.pose, { armsUp: 1, squash: 1.06 });
    if (pose === "fly") Object.assign(rig.pose, { fly: 1, heat: 1 });
    if (pose === "hero") Object.assign(rig.pose, { hero: 1, lift: num("lift", 1), squash: 0.94 });
    if (pose === "sit") Object.assign(rig.pose, { sit: 1, type: 1 });
    if (pose === "shock") rig.pose.shock = 1;
    if (pose === "flat") Object.assign(rig.pose, { flat: 1, shock: 1 });
    rig.pose.turn = num("turn");
    rig.look.set(num("lx"), num("ly"));
    rig.update(0.001);
    for (let i = 0; i < 40; i++) rig.update(num("phase", 1.5) / 15 / 40);
  }, [rig]);
  useFrame(() => rig.update(0));
  return <primitive object={rig.object} position={[0, num("y", -2.5), 0]} />;
};

const IgnoStudio = () => q.get("shot") === "fest" ? <FestPoster /> : (
  <div style={{ width: 900, height: 1000 }}>
    <style>{"html,body{background:transparent!important}"}</style>
    <Canvas shadows={q.has("noshadow") ? false : "soft"} dpr={1} gl={{ alpha: true, toneMapping: NeutralToneMapping, preserveDrawingBuffer: true }} camera={{ position: [0, 0.6, 16], fov: num("fov", 22) }}>
      <Studio />
      <Model />
    </Canvas>
  </div>
);

export default IgnoStudio;

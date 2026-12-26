import { useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";

/** Softbox lighting shared by every scene. Rendered once, so it costs nothing per frame. */
const Studio = () => {
  // Reading back what the graphics card thought of each shader stops everything until it answers. Only useful while building the site.
  useThree((s) => s.gl).debug.checkShaderErrors = import.meta.env.DEV;
  return (
  <>
    <ambientLight intensity={0.7} color="#fff6ec" />
    <directionalLight
      position={[-7, 13, 10]}
      intensity={2.1}
      color="#fff3e2"
      castShadow
      shadow-mapSize={[1024, 1024]}
      shadow-radius={7}
      shadow-bias={-0.0006}
      shadow-normalBias={0.03}
    >
      <orthographicCamera attach="shadow-camera" args={[-10, 10, 10, -6, 1, 40]} />
    </directionalLight>
    <Environment resolution={256} frames={1}>
      <color attach="background" args={["#2b3335"]} />
      <Lightformer form="rect" intensity={3.2} position={[-6, 6, 6]} scale={[7, 4, 1]} target={[0, 1, 0]} color="#fff1df" />
      <Lightformer form="rect" intensity={1.6} position={[8, 4, 3]} scale={[3, 8, 1]} target={[0, 1, 0]} color="#cfe9ea" />
      <Lightformer form="rect" intensity={2.4} position={[0, 6, -8]} scale={[14, 1.4, 1]} target={[0, 1, 0]} color="#ffb067" />
    </Environment>
  </>
  );
};

export default Studio;

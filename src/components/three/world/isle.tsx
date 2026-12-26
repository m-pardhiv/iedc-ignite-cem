import { useMemo } from "react";
import * as THREE from "three";
import { haloTexture } from "../models";
import { boulder } from "./rock";

/** A floating island about 1 unit in radius: flat on top at y = 0, narrowing to a point underneath. Wear it with lavaRock. */
export function isle(seed: number) {
  const top = 0.34, geo = boulder(seed, { top, crackScale: 0.32 });
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) - top, deep = Math.min(1, Math.max(0, -y) / 1.2);
    const taper = 1 - 0.5 * deep ** 1.3;
    pos.setXYZ(i, pos.getX(i) * taper, y * (1 + deep * 0.35), pos.getZ(i) * taper);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Soft additive glow that always faces the viewer. */
export const Halo = ({ position, scale, opacity = 0.6 }: { position?: [number, number, number]; scale: number | [number, number, number]; opacity?: number }) => (
  <sprite position={position} scale={scale} raycast={() => null}>
    <spriteMaterial map={haloTexture()} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} />
  </sprite>
);

/** An open laptop, seen from behind the screen. The hinge is at the origin and the keyboard runs towards -z. */
export const Laptop = () => {
  const flame = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.15);
    s.bezierCurveTo(-0.13, -0.14, -0.13, 0, -0.06, 0.08);
    s.bezierCurveTo(-0.05, 0.02, -0.02, 0.02, -0.01, 0.04);
    s.bezierCurveTo(-0.01, 0.11, 0.02, 0.16, 0.05, 0.2);
    s.bezierCurveTo(0.05, 0.1, 0.13, 0.06, 0.12, -0.04);
    s.bezierCurveTo(0.11, -0.12, 0.06, -0.15, 0, -0.15);
    return new THREE.ShapeGeometry(s, 10);
  }, []);
  const shell = <meshPhysicalMaterial color="#16272D" roughness={0.38} metalness={0.5} clearcoat={0.5} />;
  return (
    <group>
      <mesh position={[0, 0.03, -0.52]} castShadow><boxGeometry args={[1.62, 0.06, 1.04]} />{shell}</mesh>
      <group rotation-x={0.22}>
        <mesh position={[0, 0.53, 0]} castShadow><boxGeometry args={[1.62, 1.04, 0.05]} />{shell}</mesh>
        <mesh geometry={flame} position={[0, 0.51, 0.027]} scale={1.25}><meshBasicMaterial color="#FF8A3A" toneMapped={false} /></mesh>
        <mesh position={[0, 0.53, -0.027]} rotation-y={Math.PI}><planeGeometry args={[1.5, 0.92]} /><meshBasicMaterial color="#CFF3F5" toneMapped={false} /></mesh>
      </group>
      <Halo position={[0, 0.55, 0.16]} scale={0.9} opacity={0.35} />
      <pointLight position={[0, 0.7, -0.4]} color="#BFEFF2" intensity={2.2} distance={3} decay={1.8} />
    </group>
  );
};

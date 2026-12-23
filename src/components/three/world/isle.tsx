import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { haloTexture } from "../models";
import { boulder, seeded } from "./rock";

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

/** A trail of light through the air, with a bright spark running along it. `lit` 0 to 1 draws it out from its start, over a faint line of the whole way. */
export const Ribbon = ({ points, width = 0.035, speed = 0.05, lit, calm }: { points: [number, number, number][]; width?: number; speed?: number; lit?: { v: number }; calm: boolean }) => {
  const spark = useRef<THREE.Group>(null);
  const { curve, core, haze, path } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, "centripetal");
    const n = points.length * 26;
    return { curve, path: new THREE.TubeGeometry(curve, n, width * 0.5, 5), core: new THREE.TubeGeometry(curve, n, width, 6), haze: new THREE.TubeGeometry(curve, n, width * 6, 12) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(points), width]);
  useEffect(() => () => { core.dispose(); haze.dispose(); }, [core, haze]);
  // Brightest along the middle and gone by the edge, so the glow has no outline.
  const soft = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }",
    fragmentShader: "varying vec3 vN; varying vec3 vV; void main(){ float k = max(0.0, dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(1.0, 0.36, 0.08, pow(k, 3.0) * 0.4); }",
  }), []);
  useFrame(({ clock }) => {
    const reach = lit ? lit.v : 1;
    // Whole rings of the tube only, so the cut end stays clean.
    core.setDrawRange(0, Math.floor((core.index!.count * reach) / 36) * 36);
    haze.setDrawRange(0, Math.floor((haze.index!.count * reach) / 72) * 72);
    const k = calm ? 0.5 : (clock.elapsedTime * speed) % 1;
    spark.current!.visible = k < reach;
    curve.getPointAt(k, spark.current!.position);
  });
  return (
    <>
      <mesh geometry={core} raycast={() => null}><meshBasicMaterial color="#FF8A3A" toneMapped={false} fog={false} /></mesh>
      {lit && <mesh geometry={path} raycast={() => null}><meshBasicMaterial color="#3F93A4" transparent opacity={0.4} depthWrite={false} /></mesh>}
      <mesh geometry={haze} material={soft} raycast={() => null} />
      <group ref={spark}><Halo scale={width * 30} opacity={0.95} /></group>
    </>
  );
};

/** A far-off teal planet, lit from one side. */
export const Planet = ({ position, radius, calm }: { position: [number, number, number]; radius: number; calm: boolean }) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: "varying vec3 vN; varying vec3 vP; varying vec3 vV; void main(){ vP = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.0); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `
      varying vec3 vN; varying vec3 vP; varying vec3 vV; uniform float uTime;
      float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
        return mix(mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x), mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x), mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z); }
      float fbm(vec3 p){ return noise(p)*0.5 + noise(p*2.1)*0.26 + noise(p*4.3)*0.15 + noise(p*8.7)*0.09; }
      void main(){
        float c = cos(uTime), s = sin(uTime);
        vec3 p = normalize(vP); p.xz = mat2(c, -s, s, c) * p.xz;
        float n = fbm(p * 3.2 + fbm(p * 2.0) * 1.4);
        float sun = smoothstep(-0.25, 0.95, dot(normalize(vN), normalize(vec3(0.62, 0.5, 0.5))));
        float rim = pow(1.0 - max(0.0, dot(normalize(vN), vV)), 3.0);
        vec3 land = mix(vec3(0.03, 0.15, 0.19), vec3(0.2, 0.47, 0.53), smoothstep(0.3, 0.72, n));
        gl_FragColor = vec4(land * (0.1 + sun * 0.42) + vec3(0.16, 0.5, 0.57) * rim * (0.1 + sun * 0.7), 1.0);
        #include <colorspace_fragment>
      }`,
  }), []);
  useFrame(({ clock }) => { if (!calm) mat.uniforms.uTime.value = clock.elapsedTime * 0.012; });
  return <mesh position={position} material={mat} raycast={() => null}><sphereGeometry args={[radius, 64, 48]} /></mesh>;
};

/** Lit windows, one tile = one floor. */
function windows() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!, rand = seeded(5);
  g.fillStyle = "#000";
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const on = rand();
    if (on < 0.62) continue;
    g.fillStyle = on > 0.9 ? "#FFC98A" : on > 0.76 ? "#FF8A3A" : "#7A3410";
    g.fillRect(x * 32 + 7, y * 32 + 6, 18, 20);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** A small city of cut-stone towers with lamps on. Stands on y = 0 and fills a circle of radius 1. */
export const City = ({ seed = 9, count = 26 }: { seed?: number; count?: number }) => {
  const geo = useMemo(() => {
    const rand = seeded(seed), parts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < count; i++) {
      const a = i * 2.399963, d = Math.sqrt((i + 0.4) / count) * 0.86;
      const w = 0.1 + rand() * 0.09, h = (1 - d * 0.74) * (0.7 + rand() * 0.95), spire = rand() < 0.3, cap = w * (spire ? 1.5 : 0.3);
      const box = new THREE.BoxGeometry(w, h, w), uv = box.attributes.uv, off = rand();
      for (let k = 0; k < uv.count; k++) uv.setXY(k, Math.round(off * 8) / 8 + uv.getX(k) * 0.375, uv.getY(k) * Math.max(0.25, Math.round(h * 14) / 8));
      box.translate(0, h / 2, 0);
      const roof = new THREE.CylinderGeometry(spire ? 0 : w * 0.46, w * 0.7071, cap, 4, 1).rotateY(Math.PI / 4).translate(0, h + cap / 2, 0);
      const ruv = roof.attributes.uv;
      for (let k = 0; k < ruv.count; k++) ruv.setXY(k, 0.01, 0.01); // no windows in a roof
      for (const g of [box, roof]) parts.push(g.rotateY(0).translate(Math.cos(a) * d, 0, Math.sin(a) * d));
    }
    return mergeGeometries(parts)!;
  }, [seed, count]);
  const lamps = useMemo(windows, []);
  return (
    <mesh geometry={geo} castShadow receiveShadow raycast={() => null}>
      <meshStandardMaterial color="#123B47" roughness={0.42} metalness={0.3} envMapIntensity={0.55} emissive="#FFFFFF" emissiveMap={lamps} emissiveIntensity={1.15} />
    </mesh>
  );
};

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

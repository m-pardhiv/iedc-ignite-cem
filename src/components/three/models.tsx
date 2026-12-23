import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

/** The small 3D objects used around the site. All are about 2.5 units tall and sit round the origin. */
export const PETROL = "#17606F", PAPER = "#F7F9F8", FLAME = "#FF7A2F", GOLD = "#FFB347";
const COIL_OFF = new THREE.Color("#8A5A3C"), COIL_ON = new THREE.Color("#FFF1CF");

export const Gloss = ({ color, glow = 0 }: { color: string; glow?: number }) => (
  <meshPhysicalMaterial color={color} roughness={0.28} clearcoat={0.8} clearcoatRoughness={0.2} emissive={color} emissiveIntensity={glow} />
);

const lathe = (points: [number, number][], smooth = true) => {
  const v = points.map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(smooth ? new THREE.SplineCurve(v).getPoints(48) : v, 56);
};

let halo: THREE.CanvasTexture | undefined;
/** A soft round glow, drawn once and shared. */
export const haloTexture = () => {
  if (halo) return halo;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!, fade = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, "rgba(255,214,150,1)");
  fade.addColorStop(0.3, "rgba(255,170,80,.42)");
  fade.addColorStop(1, "rgba(255,140,50,0)");
  g.fillStyle = fade;
  g.fillRect(0, 0, 128, 128);
  return (halo = new THREE.CanvasTexture(c));
};

/** `power` 0 = off, 1 = shining. */
export const Bulb = ({ power }: { power?: { v: number } }) => {
  const glassMat = useRef<THREE.MeshPhysicalMaterial>(null), coilMat = useRef<THREE.MeshBasicMaterial>(null), light = useRef<THREE.PointLight>(null), aura = useRef<THREE.SpriteMaterial>(null), heart = useRef<THREE.SpriteMaterial>(null);
  useFrame(() => {
    if (!power) return;
    glassMat.current!.emissiveIntensity = power.v * 0.62;
    glassMat.current!.opacity = 0.24 + power.v * 0.04;
    aura.current!.opacity = power.v * 0.85;
    if (heart.current) heart.current.opacity = Math.min(1, power.v);
    coilMat.current!.color.copy(COIL_OFF).lerp(COIL_ON, power.v);
    light.current!.intensity = power.v * 26;
  });
  const glass = useMemo(() => lathe([[0.001, 1.25], [0.42, 1.14], [0.8, 0.72], [0.9, 0.22], [0.7, -0.28], [0.44, -0.66], [0.38, -0.86]]), []);
  const coil = useMemo(() => {
    const pts = Array.from({ length: 80 }, (_, i) => {
      const t = i / 79;
      return new THREE.Vector3((t - 0.5) * 0.78, 0.32 + Math.sin(t * Math.PI * 7) * 0.12, Math.cos(t * Math.PI * 7) * 0.12);
    });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.035, 8);
  }, []);
  return (
    <>
      <mesh geometry={glass} renderOrder={2}>
        <meshPhysicalMaterial ref={glassMat} color="#FFC27A" emissive="#FF7414" emissiveIntensity={0} transparent opacity={0.3} roughness={0.06} clearcoat={1} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh geometry={coil}><meshBasicMaterial ref={coilMat} color={FLAME} toneMapped={false} /></mesh>
      {power && <sprite position={[0, 0.34, 0]} scale={3.1} renderOrder={1}><spriteMaterial ref={aura} map={haloTexture()} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite>}
      {power && <sprite position={[0, 0.32, 0.2]} scale={[1.5, 1.05, 1]} renderOrder={3}><spriteMaterial ref={heart} map={haloTexture()} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite>}
      {power && <pointLight ref={light} position={[0, 0.3, 0.6]} color="#FFC078" distance={9} decay={1.8} intensity={0} />}
      {[-0.36, 0.36].map((x) => (
        <mesh key={x} position={[x * 0.78, -0.24, 0]} rotation-z={x * -0.42}><cylinderGeometry args={[0.022, 0.022, 1.12, 8]} /><Gloss color={PETROL} /></mesh>
      ))}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, -0.94 - i * 0.17, 0]} rotation-x={Math.PI / 2} castShadow><torusGeometry args={[0.32 - i * 0.02, 0.1, 16, 48]} /><Gloss color={PETROL} /></mesh>
      ))}
      <mesh position={[0, -1.13, 0]}><cylinderGeometry args={[0.34, 0.26, 0.54, 40]} /><Gloss color={PETROL} /></mesh>
    </>
  );
};

/** `thrust` lengthens the flame. */
export const Rocket = ({ thrust }: { thrust?: { v: number } }) => {
  const hull = useMemo(() => lathe([[0.36, -0.86], [0.56, -0.4], [0.62, 0.08], [0.5, 0.62], [0.3, 0.98]]), []);
  const nose = useMemo(() => lathe([[0.31, 0.96], [0.16, 1.24], [0.001, 1.42]]), []);
  const fin = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0.44, 0.02);
    s.quadraticCurveTo(1, -0.3, 0.98, -1.06);
    s.quadraticCurveTo(0.7, -0.78, 0.34, -0.76);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4 });
    g.translate(0, 0, -0.045);
    return g;
  }, []);
  const plume = useMemo(() => lathe([[0.001, -1.75], [0.12, -1.42], [0.27, -1.08], [0.24, -0.86], [0.001, -0.8]]), []);
  const jet = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const more = thrust?.v ?? 0;
    jet.current?.scale.set(1 + Math.sin(t * 19) * 0.05 + more * 0.35, 1 + Math.sin(t * 13) * 0.1 + more * 0.9, 1 + more * 0.35);
  });
  return (
    <group rotation-z={-0.42}>
      <mesh geometry={hull} castShadow><meshPhysicalMaterial color={PAPER} roughness={0.28} clearcoat={0.8} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={nose}><Gloss color={PETROL} /></mesh>
      {[0, 1, 2].map((i) => <mesh key={i} geometry={fin} rotation-y={0.4 + (i * Math.PI * 2) / 3} castShadow><Gloss color={PETROL} /></mesh>)}
      <group position={[0, 0.3, 0.55]} rotation-x={-0.12}>
        <mesh><torusGeometry args={[0.2, 0.05, 16, 40]} /><Gloss color={PETROL} /></mesh>
        <mesh rotation-x={Math.PI / 2}><cylinderGeometry args={[0.19, 0.19, 0.05, 32]} /><Gloss color={GOLD} glow={0.25} /></mesh>
      </group>
      <group ref={jet} position={[0, -0.86, 0]}>
        <mesh geometry={plume} position={[0, 0.86, 0]}><meshBasicMaterial color={FLAME} toneMapped={false} /></mesh>
      </group>
    </group>
  );
};

/** `apart` 0 = linked, 1 = pulled away from each other. */
export const Rings = ({ apart }: { apart?: { v: number } }) => {
  const parts = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => {
    if (apart) parts.current.forEach((g) => { if (g) g.position.x = 0.52 + apart.v * 0.62; });
  });
  return (
    <group rotation-z={0.2}>
      {[PETROL, PAPER, FLAME].map((color, i) => {
        const a = (i * Math.PI * 2) / 3 + Math.PI / 2;
        return (
          <group key={color} rotation-z={a}>
            <group ref={(g) => { parts.current[i] = g; }} position={[0.52, 0, 0]}>
              <mesh rotation={[0.42, 0.42, 0]} castShadow><torusGeometry args={[0.74, 0.155, 24, 80]} /><Gloss color={color} /></mesh>
            </group>
          </group>
        );
      })}
    </group>
  );
};

const gearShape = (teeth: number, r: number) => {
  const s = new THREE.Shape(), step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    ([[0, r], [0.22, r], [0.32, r * 1.24], [0.62, r * 1.24], [0.74, r]] as const).forEach(([k, d], j) => {
      const x = Math.cos(a + k * step) * d, y = Math.sin(a + k * step) * d;
      if (i === 0 && j === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    });
  }
  s.closePath();
  s.holes.push(new THREE.Path().absarc(0, 0, r * 0.42, 0, Math.PI * 2, true));
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 3, curveSegments: 32 });
  return g.translate(0, 0, -0.12);
};

/** Two meshing gears. `spin` is the big gear's angle. */
export const Gears = ({ spin }: { spin: { v: number } }) => {
  const big = useRef<THREE.Mesh>(null), small = useRef<THREE.Mesh>(null);
  const [a, b] = useMemo(() => [gearShape(12, 0.72), gearShape(8, 0.46)], []);
  useFrame((_, dt) => {
    spin.v += Math.min(dt, 0.05) * 0.5;
    big.current!.rotation.z = spin.v;
    small.current!.rotation.z = -spin.v * 1.5 + 0.12;
  });
  return (
    <>
      <mesh ref={big} geometry={a} position={[-0.32, -0.28, 0]} castShadow><Gloss color={PAPER} /></mesh>
      <mesh ref={small} geometry={b} position={[0.68, 0.72, 0]} castShadow><Gloss color={FLAME} /></mesh>
    </>
  );
};

/** Four steps up to a flag. */
export const Steps = ({ wave }: { wave: { v: number } }) => {
  const flag = useMemo(() => new THREE.PlaneGeometry(0.78, 0.46, 16, 1).translate(0.39, 0, 0), []);
  useFrame(({ clock }) => {
    const at = flag.attributes.position, t = clock.elapsedTime * 4;
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i);
      at.setZ(i, Math.sin(x * 6 - t) * x * (0.13 + wave.v * 0.16));
    }
    at.needsUpdate = true;
    flag.computeVertexNormals();
  });
  return (
    <group position={[0, -1.1, 0]}>
      {[0, 1, 2, 3].map((i) => {
        const h = 0.34 * (i + 1);
        return (
          <mesh key={i} position={[-0.75 + i * 0.5, h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.47, h, 0.95]} /><Gloss color={i === 3 ? PETROL : PAPER} />
          </mesh>
        );
      })}
      <mesh position={[0.75, 2.02, 0]} castShadow><cylinderGeometry args={[0.032, 0.032, 1.35, 12]} /><Gloss color={GOLD} /></mesh>
      <mesh geometry={flag} position={[0.78, 2.42, 0]} castShadow><meshStandardMaterial color={FLAME} side={THREE.DoubleSide} roughness={0.6} /></mesh>
    </group>
  );
};

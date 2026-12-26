import { useEffect, useLayoutEffect, useMemo, useRef, type MutableRefObject, type RefObject } from "react";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { gsap } from "gsap";
import { StageCanvas, Embers, Glow, usePointer } from "./stage";
import { useIgno } from "./useIgno";
import { LooseRock } from "./world/World";
import { boulder, createLava, lavaRock } from "./world/rock";
import { Halo, isle, Laptop } from "./world/isle";

interface Props {
  image: string;
  /** Shown over the picture for as long as it is set. */
  preview: HTMLCanvasElement | null;
  /** Everything beside each other over the scene, or the screen above its words with Igno next to them. */
  wide: boolean;
  /** Laid over the screen's glass, corner to corner. */
  face: RefObject<HTMLElement>;
  /** Kept beside Igno's head. */
  shout: RefObject<HTMLElement>;
  /** The pointer is on the screen, so Igno looks up at it. */
  watching: MutableRefObject<boolean>;
  /** Comes together the first time it is seen. */
  shown: boolean;
  calm: boolean;
}

const W = 9.2, H = 4.6, R = 0.34, DEPTH = 0.5;

const rounded = (w: number, h: number, r: number) => {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y).absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r).absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h).absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r).absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
};

/** Light caught in the edge of a pane: cool along the top, flame where it meets the stand. */
const Rim = ({ w, h, r, z, width = 0.024, power = 1 }: { w: number; h: number; r: number; z: number; width?: number; power?: number }) => {
  const geo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(rounded(w, h, r).getSpacedPoints(220).slice(0, -1).map((p) => new THREE.Vector3(p.x, p.y, z)), true);
    const g = new THREE.TubeGeometry(curve, 440, width, 6, true), pos = g.attributes.position, col = new Float32Array(pos.count * 3);
    const top = new THREE.Color("#A9EDF3"), mid = new THREE.Color("#2F7F90"), low = new THREE.Color("#FFA04D"), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const k = pos.getY(i) / h + 0.5;
      if (k > 0.42) c.lerpColors(mid, top, (k - 0.42) / 0.58);
      else c.lerpColors(low, mid, k / 0.42);
      col.set([c.r * power, c.g * power, c.b * power], i * 3);
    }
    return g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  }, [w, h, r, z, width, power]);
  return <mesh geometry={geo} raycast={() => null}><meshBasicMaterial vertexColors toneMapped={false} /></mesh>;
};

const Pane = ({ w, h, opacity }: { w: number; h: number; opacity: number }) => {
  const geo = useMemo(() => new THREE.ExtrudeGeometry(rounded(w, h, R + 0.12), { depth: DEPTH, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -DEPTH), [w, h]);
  return (
    <>
      <mesh geometry={geo} raycast={() => null}><meshPhysicalMaterial color="#2C8497" transparent opacity={opacity} roughness={0.08} metalness={0.1} clearcoat={1} envMapIntensity={1.4} depthWrite={false} /></mesh>
      <Rim w={w} h={h} r={R + 0.12} z={0} />
      <Rim w={w} h={h} r={R + 0.12} z={-DEPTH} width={0.014} power={0.7} />
    </>
  );
};

/** The big screen. Previews fade in over its own picture, and over each other. */
const Screen = ({ image, preview, calm }: { image: string; preview: HTMLCanvasElement | null; calm: boolean }) => {
  const map = useLoader(THREE.TextureLoader, image);
  // Two sheets that take turns. They borrow the main picture until there is a preview, so their material is ready in time.
  const sheets = useRef<(THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> | null)[]>([]), front = useRef(0);
  const shots = useMemo(() => new Map<HTMLCanvasElement, THREE.CanvasTexture>(), []);
  useEffect(() => () => shots.forEach((t) => t.dispose()), [shots]);
  useEffect(() => {
    if (!preview) return;
    let shot = shots.get(preview);
    if (!shot) {
      shots.set(preview, (shot = new THREE.CanvasTexture(preview)));
      shot.colorSpace = THREE.SRGBColorSpace;
      shot.anisotropy = 8;
    }
    if (sheets.current[front.current]!.material.map === shot) return;
    front.current = 1 - front.current;
    const top = sheets.current[front.current]!, under = sheets.current[1 - front.current]!;
    top.material.map = shot;
    top.material.opacity = 0;
    top.renderOrder = 3;
    under.renderOrder = 2;
  }, [preview, shots]);
  useFrame((_, delta) => {
    const step = calm ? 1 : Math.min(delta, 0.05) / 0.32, top = sheets.current[front.current]!, under = sheets.current[1 - front.current]!;
    top.material.opacity = THREE.MathUtils.clamp(top.material.opacity + (preview ? step : -step), 0, 1);
    // The one below only goes once it is covered.
    if (!preview) under.material.opacity = Math.max(0, under.material.opacity - step);
    else if (top.material.opacity === 1) under.material.opacity = 0;
  });
  const face = useMemo(() => {
    const g = new THREE.ShapeGeometry(rounded(W, H, R), 14), pos = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / W + 0.5, pos.getY(i) / H + 0.5);
    return g;
  }, []);
  useLayoutEffect(() => {
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    map.repeat.setScalar(0.95);
    map.offset.setScalar(0.025);
  }, [map]);
  return (
    <>
      <Pane w={W + 0.44} h={H + 0.44} opacity={0.3} />
      <mesh geometry={face} position={[0, 0, 0.03]}><meshBasicMaterial map={map} toneMapped={false} fog={false} /></mesh>
      {[0, 1].map((i) => (
        <mesh key={i} ref={(m) => { sheets.current[i] = m as typeof sheets.current[number]; }} geometry={face} position={[0, 0, 0.04]} raycast={() => null}>
          <meshBasicMaterial map={map} transparent opacity={0} depthWrite={false} toneMapped={false} fog={false} />
        </mesh>
      ))}
    </>
  );
};

const RING = "#FF9445";
/** Stacked discs with a thin ring of light round the foot. */
const Stand = ({ power }: { power: { v: number } }) => {
  const ring = useRef<THREE.MeshBasicMaterial>(null), haze = useRef<THREE.MeshBasicMaterial>(null), light = useRef<THREE.PointLight>(null);
  const spill = useMemo(() => {
    const g = new THREE.RingGeometry(5.2, 8.2, 128, 6), pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color("#FF7A2F");
    for (let i = 0; i < pos.count; i++) {
      const d = Math.hypot(pos.getX(i), pos.getY(i)), k = d < 6.2 ? (d - 5.2) : Math.max(0, 1 - (d - 6.2) / 2);
      col.set([c.r * k * k * 0.2, c.g * k * k * 0.2, c.b * k * k * 0.2], i * 3);
    }
    return g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  }, []);
  const color = useMemo(() => ({ off: new THREE.Color("#2B7485"), on: new THREE.Color(RING) }), []);
  useFrame(() => {
    const v = power.v;
    ring.current!.color.lerpColors(color.off, color.on, Math.min(1, v));
    haze.current!.opacity = v;
    light.current!.intensity = v * 13;
  });
  const disc = (radius: number, y: number, tint: string) => (
    <mesh position={[0, y, 0]} receiveShadow castShadow raycast={() => null}><cylinderGeometry args={[radius, radius * 1.03, 0.24, 96]} /><meshPhysicalMaterial color={tint} roughness={0.62} envMapIntensity={0.16} /></mesh>
  );
  return (
    <group scale={[1, 1, 0.66]}>
      {disc(5.35, 0, "#11404D")}
      {disc(5.8, -0.24, "#0D3440")}
      {disc(6.35, -0.5, "#0A2A34")}
      <mesh position={[0, -0.34, 0]} rotation-x={Math.PI / 2} raycast={() => null}><torusGeometry args={[6.18, 0.03, 12, 160]} /><meshBasicMaterial ref={ring} toneMapped={false} /></mesh>
      <mesh geometry={spill} position={[0, -0.36, 0]} rotation-x={-Math.PI / 2} raycast={() => null}><meshBasicMaterial ref={haze} vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>
      <pointLight ref={light} position={[0, 1.5, 3.4]} color="#FF8A3A" distance={11} decay={1.7} />
    </group>
  );
};

/** CSS that lays a flat element over four points on the page. */
function quad(w: number, h: number, p: THREE.Vector2[]) {
  const [a, b, c, d] = p; // top left, top right, bottom right, bottom left
  const dx1 = b.x - c.x, dx2 = d.x - c.x, dx3 = a.x - b.x + c.x - d.x;
  const dy1 = b.y - c.y, dy2 = d.y - c.y, dy3 = a.y - b.y + c.y - d.y;
  const det = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / det, k = (dx1 * dy3 - dx3 * dy1) / det;
  const m = [
    (b.x - a.x + g * b.x) / w, (b.y - a.y + g * b.y) / w, 0, g / w,
    (d.x - a.x + k * d.x) / h, (d.y - a.y + k * d.y) / h, 0, k / h,
    0, 0, 1, 0, a.x, a.y, 0, 1,
  ];
  return `matrix3d(${m.map((v) => +v.toFixed(7)).join(",")})`;
}

const FACE = [[-W / 2, H / 2], [W / 2, H / 2], [W / 2, -H / 2], [-W / 2, -H / 2]];

const Set = ({ image, preview, wide, face, shout, watching, shown, calm }: Props) => {
  const { camera, size } = useThree();
  const rig = useIgno(), pointer = usePointer();
  // On a phone the screen fills the top of the canvas, and the canvas runs on down behind the words. Same height as the gap Events leaves for it.
  const top = wide ? size.height : Math.min(size.width * 0.78, 460);
  const edge = (z: number, distance: number) => Math.tan(THREE.MathUtils.degToRad(15)) * (size.width / top) * (distance - z);
  const lava = useMemo(() => { const l = createLava(); l.uFront.value = 1e3; return l; }, []);
  const fx = useMemo(() => ({ in: { v: calm ? 1 : 0 }, ring: { v: calm ? 1 : 0 }, jolt: { v: 0 } }), [calm]);
  const screen = useRef<THREE.Group>(null), perch = useRef<THREE.Group>(null), rock = useRef<THREE.Group>(null);
  // Known before anything is placed, so the islands start where they belong.
  const far = useMemo(() => {
    const span = 2 * Math.tan(THREE.MathUtils.degToRad(15)) * (size.width / top);
    return wide ? Math.max(24, 20.6 / span) : Math.max(17, 11.6 / span);
  }, [size, wide, top]);
  const pokes = useRef(0);

  const [island, islandB, rocks] = useMemo(() => [isle(12), isle(41), [11, 23, 37].map((s) => boulder(s, { crackScale: 0.17 }))], []);
  const [ground, stone] = useMemo(() => [lavaRock(lava, { color: "#17414E", amount: 0.55, glow: 1.15 }), lavaRock(lava, { color: "#15404D", amount: 0.46 })], [lava]);

  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = 30;
    cam.aspect = size.width / size.height;
    if (wide) cam.clearViewOffset();
    else cam.setViewOffset(size.width, top, 0, 0, size.width, size.height);
    cam.updateProjectionMatrix();
  }, [camera, size, wide, top]);

  useEffect(() => {
    rig.pose.sit = 1;
    rig.object.traverse((o) => { o.castShadow = o.castShadow && o !== rig.shadow; });
    rig.shadow.visible = false;
  }, [rig]);

  useEffect(() => {
    if (!shown || calm) return;
    const t = gsap.timeline();
    t.to(fx.in, { v: 1, duration: 1.3, ease: "power3.out" })
      .to(fx.ring, { v: 1, duration: 0.9, ease: "power2.out" }, 0.7)
      .call(() => { rig.play("wave"); }, [], 1.5);
    return () => { t.kill(); };
  }, [shown, calm, fx, rig]);

  const v3 = useMemo(() => new THREE.Vector3(), []), corners = useMemo(() => FACE.map(() => new THREE.Vector2()), []);
  const toPage = (x: number, y: number, z: number, from: THREE.Object3D, out: THREE.Vector2) => {
    v3.set(x, y, z).applyMatrix4(from.matrixWorld).project(camera);
    return out.set((v3.x * 0.5 + 0.5) * size.width, (0.5 - v3.y * 0.5) * size.height);
  };
  const spot = useMemo(() => new THREE.Vector2(), []), placed = useRef("");

  /** Igno's island. On a phone it is at the bottom right, beside the words, and faces the middle. */
  const place = useMemo(() => {
    if (wide) return { at: [-(edge(0.6, far) - 2.3), -1.5, 0.6], tip: 0, press: 1 };
    const half = top / 2, t = Math.tan(THREE.MathUtils.degToRad(15)) / half, down = Math.atan(1.65 / far), deep = far - 2.6;
    const x = (Math.min(size.width / 2, 310) - 68) * t, y = (half - (size.height - 74)) * t;
    return {
      at: [x * deep, 1.3 + (y * Math.cos(down) - Math.sin(down)) * deep, far - (Math.cos(down) + y * Math.sin(down)) * deep],
      // So far below the camera he would be seen from above. Tipped away to be seen from just over his head.
      tip: 0.2 - Math.atan(-y) - down,
      // Things near the edge of a wide view come out stretched. This takes it back out.
      press: Math.cos(Math.atan(-y)),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, wide, top, far]);
  const side = wide ? 1 : -1;
  // Just left of the middle, or further over when the events list needs the room. The list is placed by Events.
  const middle = useMemo(() => {
    if (!wide) return 0;
    const w = size.width, list = w < 1280 ? w - 24 - 292 : w - Math.max(84, w / 2 - 756) - 312;
    const unit = size.height / (2 * Math.tan(THREE.MathUtils.degToRad(15)) * far);
    return Math.min(-0.15, (list - 22 - w / 2) / unit - W / 2 - 0.3);
  }, [wide, size, far]);
  const ignoSize = wide ? 0.5 : 0.46;

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05), t = calm ? 0 : clock.elapsedTime, k = fx.in.v;
    camera.position.set(0, wide ? 1.7 : 1.3, far);
    camera.lookAt(0, wide ? 0.75 : -0.35, 0);
    camera.updateMatrixWorld();
    lava.uTime.value = clock.elapsedTime;
    lava.uHeat.value = 0.65 * k;

    const s = screen.current!;
    s.position.set(middle, 0.05 - (1 - k) * 3.2, 0);
    s.rotation.set(-(1 - k) * 0.5, -0.17, 0);
    s.scale.setScalar(0.6 + k * 0.4);
    s.updateMatrixWorld();
    if (face.current && wide) {
      // The screen only moves while it comes in, so after that there is nothing to place.
      const key = `${k} ${middle} ${far} ${size.width} ${size.height}`;
      if (key !== placed.current) {
        placed.current = key;
        const el = face.current;
        FACE.forEach(([x, y], i) => toPage(x, y, 0.03, s, corners[i]));
        el.style.transform = quad(el.offsetWidth, el.offsetHeight, corners);
        el.style.opacity = String(THREE.MathUtils.smoothstep(k, 0.8, 1));
      }
    }

    const p = perch.current!;
    p.position.set(place.at[0] - side * (1 - k) * 4, place.at[1] + Math.sin(t * 0.55 + 1) * (wide ? 0.12 : 0.07), place.at[2]);
    p.rotation.x = place.tip;
    p.scale.y = place.press;
    p.updateMatrixWorld();
    if (rock.current) rock.current.position.y = -3.5 + Math.sin(t * 0.5 + 3) * 0.1 - (1 - k) * 3;
    // He types, looks up at whatever you point at, and turns to the screen when you do.
    const idle = Math.sin(t * 0.45) > 0.25 && !watching.current;
    rig.pose.type = THREE.MathUtils.lerp(rig.pose.type, watching.current ? 0 : 1, 1 - Math.exp(-dt * 6));
    rig.look.set(watching.current ? 0.5 : idle ? 0.1 : pointer.current.x * 0.6 - 0.3 * side, watching.current ? 0.3 : idle ? -0.8 : pointer.current.y * 0.8 + 0.1);
    rig.update(dt);
    if (shout.current) {
      toPage(wide ? 0.5 : -0.75, wide ? 1.75 : 3.5, 0, p, spot);
      shout.current.style.transform = `translate(${spot.x.toFixed(1)}px, ${spot.y.toFixed(1)}px)`;
      const seen = String(THREE.MathUtils.smoothstep(k, 0.9, 1));
      if (shout.current.style.opacity !== seen) shout.current.style.opacity = seen;
    }
  });

  const poke = () => { if (fx.in.v > 0.98) rig.play(pokes.current++ % 2 ? "dizzy" : "wave"); };
  return (
    <>
      <group ref={screen}><Screen image={image} preview={preview} calm={calm} /></group>
      <group position={[middle, -2.72, 0]}><Stand power={fx.ring} /></group>

      <group ref={perch}>
        <mesh geometry={island} material={ground} scale={wide ? [2.15, 1.55, 1.75] : [1.7, 1.2, 1.4]} position={[0, -0.02, 0]} castShadow receiveShadow raycast={() => null} />
        {/* Side on, with the laptop beside him rather than in front of him. */}
        <group position={[wide ? -0.5 : 0.4, 0, 0]} rotation-y={0.92 * side} scale={ignoSize}>
          <group onPointerDown={(e) => { e.stopPropagation(); poke(); }} onPointerOver={() => { document.body.dataset.cursor = "grab"; }} onPointerOut={() => { delete document.body.dataset.cursor; }}>
            <primitive object={rig.object} position={[0, 0.02, -0.5]} />
          </group>
          <group position={[0.42 * side, 0, 1.6]} rotation-y={-0.42 * side} scale={1.05}><Laptop /></group>
        </group>
      </group>

      {wide && (
        <>
          {/* Weighs against Igno's island on the other side. */}
          <group ref={rock} position={[edge(0, far) - 2.1, -3.5, 0]}><mesh geometry={islandB} material={ground} scale={[1.75, 1.25, 1.35]} rotation-y={0.6} raycast={() => null} /></group>
          <LooseRock at={[-(edge(1, far) - (size.width < 1280 ? -0.3 : 0.1)), 4.1, 1]} size={0.6} seed={9} geo={rocks[2]} mat={stone} jolt={fx.jolt} calm={calm} />
          <LooseRock at={[edge(1, far) - 0.2, 2.6, 1]} size={0.56} seed={3} geo={rocks[0]} mat={stone} jolt={fx.jolt} calm={calm} />
          <LooseRock at={[-(edge(1, far) - 4.6), -3.75, 1]} size={0.3} seed={7} geo={rocks[1]} mat={stone} jolt={fx.jolt} calm={calm} />
          <LooseRock at={[edge(1, far) - 4.4, -3.8, 1]} size={0.34} seed={4} geo={rocks[1]} mat={stone} jolt={fx.jolt} calm={calm} />
        </>
      )}
      {!wide && <LooseRock at={[4.3, 2.9, -1]} size={0.5} seed={9} geo={rocks[0]} mat={stone} jolt={fx.jolt} calm={calm} />}
      <Embers count={9} />
      <Glow />
    </>
  );
};

/** The events stage: a glass screen on a stand, with Igno at his laptop beside it. */
const EventsScene = ({ active, ...props }: Props & { active: boolean }) => (
  <StageCanvas active={active}>
    <fog attach="fog" args={["#0A3642", 24, 74]} />
    <Set {...props} />
  </StageCanvas>
);

export default EventsScene;

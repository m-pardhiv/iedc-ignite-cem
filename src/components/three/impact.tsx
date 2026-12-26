import { useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

/** Same "random" numbers every time, so the table always breaks the same way. */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

/* ── Cracks ────────────────────────────────────────────────── */

type Limits = { x: number; zMin: number; zMax: number };

/** Jagged ribbons running out from the centre, with side branches and two broken hoops. */
function crackGeometry({ x: limitX, zMin, zMax }: Limits, widen: number) {
  const rand = seeded(4711);
  const pos: number[] = [];
  const inside = (x: number, z: number) => Math.abs(x) < limitX && z > zMin && z < zMax;
  const segment = (ax: number, az: number, bx: number, bz: number, wa: number, wb: number) => {
    const l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l, nz = (bx - ax) / l;
    const a = wa + widen, b = wb + widen;
    pos.push(ax + nx * a, 0, az + nz * a, bx + nx * b, 0, bz + nz * b, bx - nx * b, 0, bz - nz * b);
    pos.push(ax + nx * a, 0, az + nz * a, bx - nx * b, 0, bz - nz * b, ax - nx * a, 0, az - nz * a);
  };
  const run = (x: number, z: number, angle: number, length: number, width: number, depth: number) => {
    let gone = 0, heading = angle;
    while (gone < length) {
      const step = 0.22 + rand() * 0.4;
      heading = angle + (rand() - 0.5) * 1.15;
      const nx = x + Math.cos(heading) * step, nz = z + Math.sin(heading) * step;
      if (!inside(nx, nz)) return;
      const w = (g: number) => width * Math.pow(Math.max(0, 1 - g / length), 0.7);
      segment(x, z, nx, nz, w(gone), w(gone + step));
      if (depth && rand() < 0.42) run(nx, nz, heading + (rand() < 0.5 ? -1 : 1) * (0.5 + rand() * 0.6), length * (0.2 + rand() * 0.25), width * 0.55, depth - 1);
      x = nx; z = nz; gone += step;
    }
  };
  const arms = 13;
  const angles = Array.from({ length: arms }, (_, i) => ((i + (rand() - 0.5) * 0.6) / arms) * Math.PI * 2);
  // The table is wide and shallow, so sideways cracks run furthest.
  angles.forEach((a) => run(Math.cos(a) * 0.35, Math.sin(a) * 0.35, a, 2.4 + Math.abs(Math.cos(a)) * 4.6 * (0.7 + rand() * 0.5), 0.085, 2));
  [0.95, 1.75].forEach((r) => angles.forEach((a, i) => {
    if (rand() < 0.3) return;
    const b = angles[(i + 1) % arms] + (i === arms - 1 ? Math.PI * 2 : 0), mid = (a + b) / 2, rm = r * (0.9 + rand() * 0.22);
    segment(Math.cos(a) * r, Math.sin(a) * r, Math.cos(mid) * rm, Math.sin(mid) * rm, 0.03, 0.045);
    segment(Math.cos(mid) * rm, Math.sin(mid) * rm, Math.cos(b) * r, Math.sin(b) * r, 0.045, 0.03);
  }));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  return geo;
}

const crackVertex = `varying vec2 vAt; void main(){ vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

/** `open.v` runs the cracks out from the middle, `heat.v` is how brightly they burn. */
export const Cracks = ({ open, heat, limits }: { open: { v: number }; heat: { v: number }; limits: Limits }) => {
  const { x, zMin, zMax } = limits;
  const [edge, core] = useMemo(() => [crackGeometry({ x, zMin, zMax }, 0.045), crackGeometry({ x, zMin, zMax }, 0)], [x, zMin, zMax]);
  const uniforms = useMemo(() => ({ uReach: { value: 0 }, uHeat: { value: 0 }, uTime: { value: 0 } }), []);
  useFrame(({ clock }) => {
    uniforms.uReach.value = open.v * 8.5;
    uniforms.uHeat.value = heat.v;
    uniforms.uTime.value = clock.elapsedTime;
  });
  return (
    <group position-y={0.012}>
      <mesh geometry={edge} frustumCulled={false}>
        <shaderMaterial side={THREE.DoubleSide} uniforms={uniforms} vertexShader={crackVertex}
          fragmentShader={`varying vec2 vAt; uniform float uReach; void main(){ if (length(vAt) > uReach) discard; gl_FragColor = vec4(0.004, 0.03, 0.045, 1.0); }`} />
      </mesh>
      <mesh geometry={core} position-y={0.006} frustumCulled={false}>
        <shaderMaterial side={THREE.DoubleSide} uniforms={uniforms} vertexShader={crackVertex}
          fragmentShader={`varying vec2 vAt; uniform float uReach; uniform float uHeat; uniform float uTime;
            void main(){
              float d = length(vAt);
              if (d > uReach) discard;
              float pulse = 0.82 + 0.18 * sin(uTime * 2.6 - d * 1.7);
              float hot = clamp(uHeat * pulse * 1.25 - d * 0.11, 0.0, 1.0);
              vec3 c = mix(vec3(0.38, 0.07, 0.03), vec3(1.0, 0.36, 0.09), smoothstep(0.0, 0.5, hot));
              c = mix(c, vec3(1.0, 0.86, 0.5), smoothstep(0.6, 1.0, hot));
              gl_FragColor = vec4(c, 1.0);
            }`} />
      </mesh>
    </group>
  );
};

/* ── Rubble ────────────────────────────────────────────────── */

/** Slabs that tip up round the crater, and chips that fly off and vanish. */
export const Rubble = ({ open, burst, color }: { open: { v: number }; burst: { v: number }; color: string }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const SLABS = 15, N = 60;
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.5, 0.42, 0.34, 5, 1).toNonIndexed();
    g.computeVertexNormals();
    return g;
  }, []);
  const seeds = useMemo(() => {
    const r = seeded(99);
    return Array.from({ length: N }, (_, i) => ({ a: ((i + r() * 0.7) / (i < SLABS ? SLABS : N - SLABS)) * Math.PI * 2, r: r(), s: r(), h: r(), w: r() }));
  }, []);
  const o = useMemo(() => new THREE.Object3D(), []);
  const was = useRef({ open: -1, burst: -1 });
  useFrame(() => {
    // Nothing has moved since the last frame, which is nearly always.
    if (was.current.open === open.v && was.current.burst === burst.v) return;
    Object.assign(was.current, { open: open.v, burst: burst.v });
    seeds.forEach((s, i) => {
      if (i < SLABS) {
        const k = Math.min(1, open.v * 2.4), d = 1.7 + s.r * 0.6;
        // Kept low in front, so his fist stays in view.
        const size = (Math.sin(s.a) > 0.35 ? 0.3 + s.s * 0.2 : 0.42 + s.s * 0.5) * k;
        o.position.set(Math.cos(s.a) * d, -0.12 + k * (0.1 + s.h * 0.12), Math.sin(s.a) * d);
        o.rotation.set(0, 0, 0);
        o.rotateY(-s.a);
        o.rotateZ(k * (0.28 + s.h * 0.4));
        o.rotateY(s.w * 6);
        o.scale.set(size, 0.55 + s.w * 0.4, size);
      } else {
        const v = burst.v, d = 1 - Math.pow(1 - v, 2.2);
        o.position.set(Math.cos(s.a) * (0.8 + d * (2 + s.r * 5)), Math.max(0.05, d * (2.4 + s.h * 5) - v * v * 7.6), Math.sin(s.a) * (0.8 + d * (1.4 + s.r * 2.6)));
        o.rotation.set(v * 9 * s.w + s.a, v * 7 * s.h, v * 5);
        o.scale.setScalar(v > 0 && v < 1 ? (0.12 + s.s * 0.34) * Math.min(1, (1 - v) * 3) : 0);
      }
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[geo, undefined, N]} frustumCulled={false} castShadow receiveShadow>
      <meshStandardMaterial color={color} roughness={0.75} envMapIntensity={0.7} />
    </instancedMesh>
  );
};

/* ── Letters breaking out ──────────────────────────────────── */

/**
 * The table breaking where a letter comes up through it. `out.v` runs 0 to 1 as pieces and sparks fly,
 * `rise.v` is how far the letter is up, and the slabs round its foot stay. Sizes are in letter heights.
 */
export const Breakout = ({ x, width, seed, out, rise, color }: { x: number; width: number; seed: number; out: { v: number }; rise: { v: number }; color: string }) => {
  const rock = useRef<THREE.InstancedMesh>(null), spark = useRef<THREE.InstancedMesh>(null);
  const SLABS = 7, CHIPS = 12, SPARKS = 9;
  const [geo, dot] = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.5, 0.4, 0.5, 5, 1).toNonIndexed();
    g.computeVertexNormals();
    return [g, new THREE.IcosahedronGeometry(0.5, 0)];
  }, []);
  const bits = useMemo(() => {
    const r = seeded(seed);
    r();
    return Array.from({ length: SLABS + CHIPS + SPARKS }, () => ({ a: r(), b: r(), c: r(), d: r() }));
  }, [seed]);
  const o = useMemo(() => new THREE.Object3D(), []);
  const was = useRef(-1);
  useFrame(() => {
    const v = out.v, up = Math.min(1, rise.v * 1.6);
    if (was.current === v + up * 10) return;
    was.current = v + up * 10;
    bits.forEach((s, i) => {
      const slab = i < SLABS, hot = i >= SLABS + CHIPS;
      if (slab) {
        // Most lean outwards along the front, low enough to leave the letter clear. The rest are behind.
        const front = i < 5, along = ((front ? i / 4 : i - 5) - 0.5) * width * 1.05 + (s.a - 0.5) * 0.08, size = (0.12 + s.b * 0.13) * up;
        o.position.set(x + along, 0.01, front ? 0.3 + s.c * 0.1 : -0.32);
        o.rotation.set((front ? 0.5 : -0.5) + (s.c - 0.5) * 0.5, s.d * 6, (s.a - 0.5) * 0.7);
        o.scale.set(size * 1.25, size * 0.7, size);
      } else {
        const alive = v > 0 && v < 1 ? Math.min(1, (1 - v) * 3) : 0, high = hot ? 5.6 : 4.4;
        o.position.set(x + (s.a - 0.5) * width * (1 + v * 1.8), Math.max(0.04, v * (high * (0.55 + s.b * 0.75)) - v * v * high * 1.25), 0.24 + v * (s.c - 0.2) * 1.7);
        o.rotation.set(v * 9 * s.d, s.b * 6, v * 8 * s.c);
        o.scale.setScalar((hot ? 0.025 + s.d * 0.035 : 0.06 + s.d * 0.13) * alive);
      }
      o.updateMatrix();
      if (hot) spark.current!.setMatrixAt(i - SLABS - CHIPS, o.matrix);
      else rock.current!.setMatrixAt(i, o.matrix);
    });
    rock.current!.instanceMatrix.needsUpdate = spark.current!.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh ref={rock} args={[geo, undefined, SLABS + CHIPS]} frustumCulled={false} castShadow receiveShadow raycast={() => null}>
        <meshStandardMaterial color={color} roughness={0.75} envMapIntensity={0.7} />
      </instancedMesh>
      <instancedMesh ref={spark} args={[dot, undefined, SPARKS]} frustumCulled={false} raycast={() => null}>
        <meshBasicMaterial color="#FF8A2B" toneMapped={false} />
      </instancedMesh>
    </>
  );
};

/* ── Fire trail ────────────────────────────────────────────── */

/** Leaves solid flames behind Igno while `fire.v` is above zero. */
export const Trail = ({ actor, fire }: { actor: MutableRefObject<THREE.Object3D | null>; fire: { v: number } }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const N = 340, LIFE = 0.75;
  const geo = useMemo(() => new THREE.IcosahedronGeometry(0.5, 2), []);
  const bits = useMemo(() => Array.from({ length: N }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), dir: new THREE.Vector3(0, 1, 0), age: 9, size: 0 })), []);
  const state = useRef({ next: 0, last: new THREE.Vector3(), was: false });
  const tint = useMemo(() => ({ a: new THREE.Color("#FFE08A"), b: new THREE.Color("#FF8A2B"), c: new THREE.Color("#E5342B"), out: new THREE.Color(), o: new THREE.Object3D(), at: new THREE.Vector3(), dir: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0) }), []);
  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.05), s = state.current, { o, at, dir, up } = tint;
    if (actor.current && fire.v > 0.01) {
      at.copy(actor.current.position);
      if (!s.was) s.last.copy(at);
      dir.subVectors(at, s.last);
      if (dir.lengthSq() > 1e-5) dir.normalize();
      else dir.copy(up);
      const count = 13;
      for (let i = 0; i < count; i++) {
        const b = bits[s.next++ % N];
        // Spread along the distance covered this frame, so fast flight leaves no gaps.
        const spread = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 1.15;
        b.p.lerpVectors(s.last, at, i / count).addScaledVector(dir, -1.5 - Math.random() * 0.9);
        b.p.x += Math.cos(spread) * r;
        b.p.y += 2 + Math.sin(spread) * r;
        b.dir.copy(dir);
        b.v.set((Math.random() - 0.5) * 1.2, 0.8 + Math.random() * 1.8, (Math.random() - 0.5) * 1.2);
        b.age = Math.random() * 0.1;
        b.size = (0.45 + Math.random() * 0.75) * fire.v;
      }
      s.last.copy(at);
      s.was = true;
    } else s.was = false;
    // Nothing is burning: there is nothing to work out or to draw.
    const burning = s.was || bits.some((b) => b.age < LIFE);
    ref.current!.visible = burning;
    if (!burning) return;
    bits.forEach((b, i) => {
      b.age += dt;
      const k = b.age / LIFE;
      if (k < 1) b.p.addScaledVector(b.v, dt);
      o.position.copy(b.p);
      // Licks stretched along the flight path. They shrink near the lens, or one would fill it.
      o.quaternion.setFromUnitVectors(up, b.dir);
      const w = k < 1 ? b.size * Math.pow(1 - k, 1.2) * THREE.MathUtils.smoothstep(camera.position.distanceTo(b.p), 3, 15) : 0;
      o.scale.set(w, w * 2.1, w);
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
      ref.current!.setColorAt(i, k < 0.35 ? tint.out.lerpColors(tint.a, tint.b, k / 0.35) : tint.out.lerpColors(tint.b, tint.c, Math.min(1, (k - 0.35) / 0.65)));
    });
    ref.current!.instanceMatrix.needsUpdate = true;
    ref.current!.instanceColor!.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[geo, undefined, N]} frustumCulled={false}>
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
};

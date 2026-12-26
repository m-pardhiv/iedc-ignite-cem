import { useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { gsap } from "gsap";
import { haloTexture } from "@/components/three/models";
import { boulder, lavaRock } from "@/components/three/world/rock";
import { free, useSpace } from "./space";

const NOISE = `
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
  float smoke(vec2 p){ return noise(p) * 0.55 + noise(p * 2.1 + 3.7) * 0.28 + noise(p * 4.3 + 9.1) * 0.17; }`;
const FLAT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

/** Ash clouds, lit from below by the burning horizon. `strike` is called where you press them. */
export const Sky = ({ foot, on, strike }: { foot: number; on: { v: number }; strike: (at: THREE.Vector3) => void }) => {
  const { calm } = useSpace();
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uOn: { value: 0 } }), []);
  useFrame(({ clock }) => { uniforms.uTime.value = calm ? 20 : clock.elapsedTime; uniforms.uOn.value = on.v; });
  return (
    <mesh position={[0, foot + 22, -62]} onPointerDown={(e) => { if (free(e)) strike(e.point); }}>
      <planeGeometry args={[190, 72]} />
      <shaderMaterial depthWrite={false} fog={false} uniforms={uniforms} vertexShader={FLAT} fragmentShader={`
        varying vec2 vUv; uniform float uTime, uOn; ${NOISE}
        void main(){
          float h = vUv.y;
          vec2 p = vec2(vUv.x * 9.0 + uTime * 0.018, h * 7.0 / (0.35 + h));
          float ash = smoke(p + smoke(p * 0.7 - uTime * 0.02) * 1.4);
          vec3 night = mix(vec3(0.012, 0.045, 0.055), vec3(0.004, 0.014, 0.019), smoothstep(0.1, 0.8, h));
          float ember = exp(-max(h - 0.17, 0.0) * 6.5) * (0.35 + 0.65 * uOn);
          vec3 c = night + vec3(0.42, 0.075, 0.012) * ember * (0.45 + ash * 0.9);
          c += vec3(0.05, 0.075, 0.075) * smoothstep(0.5, 0.82, ash) * smoothstep(0.95, 0.3, h) * 0.55;
          c *= 1.0 - 0.55 * smoothstep(0.42, 0.7, smoke(p * 1.7 + 11.0)) * smoothstep(0.1, 0.35, h);
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`} />
    </mesh>
  );
};

/** The dark sun behind him. */
export const Eclipse = ({ position, size, on }: { position: [number, number, number]; size: number; on: { v: number } }) => {
  const { calm } = useSpace();
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uOn: { value: 0 } }), []);
  useFrame(({ clock }) => { uniforms.uTime.value = calm ? 8 : clock.elapsedTime; uniforms.uOn.value = on.v; });
  return (
    <mesh position={position} scale={size * 6} raycast={() => null}>
      <planeGeometry />
      <shaderMaterial transparent depthWrite={false} fog={false} uniforms={uniforms} vertexShader={FLAT} fragmentShader={`
        varying vec2 vUv; uniform float uTime, uOn; ${NOISE}
        void main(){
          vec2 p = (vUv - 0.5) * 6.0; float r = length(p), a = atan(p.y, p.x);
          // The disc is 1 across the radius. Streamers of fire stand off its edge.
          vec2 ring = vec2(cos(a), sin(a));
          float tongue = smoke(ring * 2.3 + vec2(uTime * 0.05, -uTime * 0.03) + r * 0.25), fine = smoke(ring * 7.0 - uTime * 0.06 + r * 0.6);
          float off = max(r - 1.0, 0.0), reach = 0.16 + tongue * tongue * 1.25;
          float corona = exp(-off / (reach * 0.55)) * (0.55 + fine * 0.8) * smoothstep(0.985, 1.01, r);
          float rim = exp(-abs(r - 1.012) * 46.0);
          vec3 c = vec3(1.0, 0.2, 0.025) * corona * 1.15 + vec3(1.0, 0.62, 0.22) * pow(corona, 3.0) * 0.9 + vec3(1.0, 0.86, 0.6) * rim * 1.1;
          float disc = 1.0 - smoothstep(0.985, 1.005, r);
          c += vec3(0.05, 0.012, 0.006) * disc * smoothstep(0.5, 1.0, r);
          float glow = exp(-off * 1.1) * 0.28 * (1.0 - disc);
          c += vec3(0.9, 0.17, 0.02) * glow;
          float fade = smoothstep(3.0, 1.7, r);
          gl_FragColor = vec4(c * uOn, clamp(max(disc, max(corona, max(rim, glow))), 0.0, 1.0) * fade * uOn);
          #include <colorspace_fragment>
        }`} />
    </mesh>
  );
};

/** Embers rising and ash coming down, always round the camera however deep it is. */
export const Cinders = ({ count }: { count: number }) => {
  const { edge, calm, ppu } = useSpace();
  const ref = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(count * 3), kind = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const z = -13 + Math.random() * 15;
      pos.set([(Math.random() * 2 - 1) * edge(z) * 1.05, Math.random(), z], i * 3);
      kind.set([Math.random(), i % 4 ? 1 : 0], i * 2);
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aKind", new THREE.BufferAttribute(kind, 2));
    return g;
  }, [count, edge]);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uAt: { value: 0 }, uSize: { value: 1 } }), []);
  useFrame(({ clock, camera, gl }) => {
    uniforms.uTime.value = calm ? 5 : clock.elapsedTime;
    uniforms.uAt.value = camera.position.y;
    uniforms.uSize.value = ppu * gl.getPixelRatio();
  });
  return (
    <points ref={ref} geometry={geo} frustumCulled={false} raycast={() => null}>
      <shaderMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending} uniforms={uniforms}
        vertexShader={`attribute vec2 aKind; uniform float uTime, uAt, uSize; varying vec2 vKind; varying float vGlow;
          void main(){
            float span = 22.0, up = mix(-0.35, 0.5 + aKind.x * 0.9, aKind.y);
            vec3 p = position;
            // Stays put in the chasm while the camera goes by, and comes round again at the other end.
            float y = mod(position.y * span + uTime * up - uAt, span);
            p.y = uAt - span * 0.5 + y;
            p.x += sin(uTime * (0.4 + aKind.x * 0.5) + position.y * 40.0) * 0.35;
            vKind = aKind; vGlow = sin(y / span * 3.1416) * (0.55 + 0.45 * sin(uTime * (2.0 + aKind.x * 4.0) + position.y * 90.0));
            vec4 v = modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = uSize * mix(0.03, 0.055 + aKind.x * 0.05, aKind.y) * 20.0 / -v.z;
            gl_Position = projectionMatrix * v;
          }`}
        fragmentShader={`varying vec2 vKind; varying float vGlow;
          void main(){
            float d = length(gl_PointCoord - 0.5) * 2.0, a = smoothstep(1.0, 0.35, d);
            vec3 c = mix(vec3(0.22, 0.25, 0.25), mix(vec3(1.0, 0.22, 0.03), vec3(1.0, 0.55, 0.16), vKind.x), vKind.y);
            gl_FragColor = vec4(c * a * max(vGlow, 0.0), 1.0);
          }`} />
    </points>
  );
};

export type Strike = (at: THREE.Vector3) => void;
const POOL = 5, BITS = 22;

/** Falling stars. A few pass far away by themselves, and one comes down wherever you press the sky. */
export const Meteors = ({ handle, foot, live }: { handle: MutableRefObject<Strike | null>; foot: number; live: MutableRefObject<boolean> }) => {
  const { lava, shake, jolt, calm, edge } = useSpace();
  const heads = useRef<(THREE.Group | null)[]>([]), flashes = useRef<(THREE.Sprite | null)[]>([]), sparks = useRef<THREE.InstancedMesh>(null);
  const rock = useMemo(() => boulder(29, { crackScale: 0.5 }), []);
  const mat = useMemo(() => { const m = lavaRock(lava, { color: "#2a1a14", amount: 0.95, glow: 2.2 }); m.fog = false; return m; }, [lava]);
  const slots = useMemo(() => Array.from({ length: POOL }, () => ({ fall: 1, boom: 1, from: new THREE.Vector3(), to: new THREE.Vector3(), size: 1, loud: false, next: 0 })), []);
  const bits = useMemo(() => Array.from({ length: BITS }, () => ({ a: Math.random() * 6.28, r: 0.3 + Math.random() * 0.7, u: Math.random(), s: Math.random() })), []);
  const tail = useMemo(() => new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), []);
  const o = useMemo(() => new THREE.Object3D(), []);
  const turn = useRef(0), quiet = useRef(2.5);

  const launch = (to: THREE.Vector3, size: number, loud: boolean) => {
    const s = slots[turn.current++ % POOL];
    gsap.killTweensOf(s);
    s.to.copy(to);
    const lean = to.x > 0 ? 1 : -1, high = loud ? 13 : 26;
    s.from.set(to.x + lean * high * 0.75, to.y + high, to.z);
    Object.assign(s, { fall: 0, boom: 1, size, loud });
    gsap.timeline()
      .to(s, { fall: 1, duration: loud ? 0.62 : 1.7, ease: loud ? "power1.in" : "none" })
      .set(s, { boom: 0 })
      .to(s, { boom: 1, duration: loud ? 1.3 : 0.9, ease: "power2.out" })
      .call(() => { if (loud) { jolt.v++; gsap.fromTo(shake, { v: 0.5 }, { v: 0, duration: 0.7, ease: "power2.out" }); } }, undefined, "<");
  };
  handle.current = (at) => {
    // From where the sky was pressed, back along the line of sight to the plain behind him.
    const z = -13, k = (20 - z) / (20 - at.z);
    launch(new THREE.Vector3(at.x * k, Math.max(foot + 0.4, at.y * k), z), 0.95, true);
  };

  useFrame(({ clock, camera }, dt) => {
    if (live.current && !calm && (quiet.current -= dt) < 0) {
      quiet.current = 2.6 + Math.random() * 4;
      launch(new THREE.Vector3((Math.random() * 2 - 1) * edge(-46) * 0.85, foot + 3 + Math.random() * 2, -46), 0.75 + Math.random() * 0.6, false);
    }
    slots.forEach((s, i) => {
      const head = heads.current[i], flash = flashes.current[i];
      if (!head || !flash) return;
      head.visible = s.fall < 1;
      if (head.visible) {
        head.position.lerpVectors(s.from, s.to, s.fall);
        const dx = s.from.x - s.to.x, dy = s.from.y - s.to.y;
        head.rotation.z = Math.atan2(-dx, dy);
        head.scale.setScalar(s.size);
        head.children[0].rotation.set(clock.elapsedTime * 3, clock.elapsedTime * 2, 0);
      }
      const b = s.boom;
      flash.visible = b < 1;
      flash.position.copy(s.to);
      flash.position.z += 0.5;
      flash.scale.setScalar(s.size * (3 + b * 9));
      flash.material.opacity = (1 - b) ** 2;
      for (let k = 0; k < BITS; k++) {
        const q = bits[k], out = 1 - (1 - b) ** 2.4;
        o.position.set(s.to.x + Math.cos(q.a) * out * q.r * 5 * s.size, s.to.y + (out * (1 + q.u * 4) - b * b * 4.6) * s.size, s.to.z + 0.6);
        o.scale.setScalar(b < 1 && b > 0 ? (0.05 + q.s * 0.12) * (1 - b) * s.size * 1.6 : 0);
        o.rotation.set(b * 8, q.a, 0);
        o.updateMatrix();
        sparks.current!.setMatrixAt(i * BITS + k, o.matrix);
      }
    });
    sparks.current!.visible = camera.position.y > foot - 12;
    sparks.current!.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      {slots.map((_, i) => (
        <group key={i}>
          <group ref={(el) => (heads.current[i] = el)} visible={false}>
            <mesh geometry={rock} material={mat} scale={0.5} raycast={() => null} />
            <mesh geometry={tail} position={[0, -0.35, 0.05]} scale={[1.5, 7.5, 1]} raycast={() => null}>
              <shaderMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending} fog={false} vertexShader={FLAT}
                fragmentShader={`varying vec2 vUv; void main(){
                  float x = abs(vUv.x - 0.5) * 2.0, w = mix(0.62, 0.05, pow(vUv.y, 0.6)), core = smoothstep(w, 0.0, x), a = core * pow(1.0 - vUv.y, 1.7) * smoothstep(0.0, 0.05, vUv.y);
                  gl_FragColor = vec4(mix(vec3(1.0, 0.18, 0.02), vec3(1.0, 0.72, 0.32), core * core * (1.0 - vUv.y)) * a * 1.25, 1.0); }`} />
            </mesh>
          </group>
          <sprite ref={(el) => (flashes.current[i] = el)} visible={false} raycast={() => null}><spriteMaterial map={haloTexture()} color="#ff8a3a" transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} /></sprite>
        </group>
      ))}
      <instancedMesh ref={sparks} args={[undefined, undefined, POOL * BITS]} frustumCulled={false} raycast={() => null}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#ff9440" toneMapped={false} fog={false} />
      </instancedMesh>
    </>
  );
};

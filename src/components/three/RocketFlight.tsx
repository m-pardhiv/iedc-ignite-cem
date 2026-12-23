import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { flight, type DockName } from "@/lib/flight";
import { haloTexture, Rocket } from "./models";
import Studio from "./Studio";

/**
 * The rocket that travels down the home page as you scroll. It lifts off the
 * launch pad in the journey, calls at every program, loops through the events
 * and the gallery, and lands beside the team. It never takes a click.
 */
interface Beat {
  /** Page scroll at which it is here. */
  at: number;
  /** A landing spot to stand on (`dock` alone) or to hover near (`dock` with dx, dy in rocket units). */
  dock?: DockName;
  dx?: number;
  dy?: number;
  /** Otherwise a place on the screen, 0 to 1. */
  x?: number;
  y?: number;
  /** Pixels per rocket unit. */
  size?: number;
}

/** The whole route, worked out again whenever the page changes size. */
function plot(): Beat[] {
  const j = flight.journey;
  if (!j) return [];
  const top = (id: string) => { const el = document.getElementById(id); return el ? el.getBoundingClientRect().top + scrollY : null; };
  const vh = innerHeight, wide = innerWidth >= 1024, near = wide ? 62 : 38, mid = wide ? 40 : 26, small = wide ? 24 : 17;
  const s = (stops: number) => j.top + stops * j.stop;
  const list: Beat[] = [
    { at: -1, dock: "pad" }, { at: s(0.14), dock: "pad" },
    { at: s(0.36), x: wide ? 0.8 : 0.72, y: 0.16, size: near },
    { at: s(0.6), x: wide ? 0.3 : 0.2, y: 0.34, size: near * 1.25 },
    { at: s(0.86), x: wide ? 0.52 : 0.12, y: wide ? 0.2 : 0.29, size: mid },
    { at: s(1.14), x: wide ? 0.6 : 0.1, y: wide ? 0.16 : 0.31, size: small * 1.2 },
    { at: s(1.42), x: wide ? 0.42 : 0.3, y: 0.2, size: mid },
    { at: s(1.8), dock: "i1" }, { at: s(2.18), dock: "i1" },
    { at: s(2.46), x: 0.5, y: 0.12, size: near },
    { at: s(2.62), x: 0.72, y: 0.4, size: near * 1.2 },
    { at: s(2.86), dock: "i2", dx: -3, dy: 3.3 }, { at: s(3.16), dock: "i2", dx: -2.8, dy: 4.3 },
    { at: s(3.5), x: 0.34, y: wide ? 0.78 : 0.5, size: near * 1.3 },
    { at: s(3.86), dock: "i3", dx: 3.2, dy: 3.4 }, { at: s(4.16), dock: "i3", dx: 3, dy: 4.4 },
    { at: s(4.5), x: 0.6, y: wide ? 0.74 : 0.5, size: near * 1.3 },
    { at: s(4.86), dock: "i4", dx: -3.2, dy: 3.2 }, { at: s(5.08), dock: "i4", dx: -3, dy: 4.2 },
  ];
  const events = top("events"), gallery = top("gallery"), team = top("team");
  if (events !== null) list.push(
    { at: events - vh * 0.55, x: 0.86, y: 0.42, size: near },
    { at: events - vh * 0.3, x: wide ? 0.62 : 0.3, y: 0.5, size: near * 1.35 },
    { at: events - vh * 0.06, x: wide ? 0.66 : 0.82, y: wide ? 0.27 : 0.39, size: mid },
    { at: events + vh * 0.14, x: wide ? 0.69 : 0.86, y: wide ? 0.2 : 0.26, size: mid },
    // On a phone the list fills the screen, so it waits out of sight until that has gone by.
    { at: events + vh * 0.4, x: wide ? 0.4 : 1.3, y: 0.16, size: near },
  );
  // A loop on the way into the gallery, later on a phone so the list of events is clear first.
  if (gallery !== null && wide) list.push(
    { at: gallery - vh * 0.62, x: 0.12, y: 0.42, size: near * 1.2 },
    { at: gallery - vh * 0.5, x: 0.3, y: 0.7, size: near * 1.35 },
    { at: gallery - vh * 0.38, x: 0.5, y: 0.44, size: near * 1.2 },
    { at: gallery - vh * 0.27, x: 0.34, y: 0.2, size: near },
    { at: gallery - vh * 0.12, x: 0.62, y: 0.16, size: mid },
    { at: gallery + vh * 0.12, x: 0.955, y: 0.24, size: mid },
  );
  else if (gallery !== null) list.push(
    { at: gallery - vh * 0.5, x: 1.3, y: 0.6, size: near },
    { at: gallery - vh * 0.36, x: 0.55, y: 0.74, size: near * 1.2 },
    { at: gallery - vh * 0.25, x: 0.18, y: 0.5, size: near * 1.2 },
    { at: gallery - vh * 0.14, x: 0.45, y: 0.24, size: near },
    { at: gallery + vh * 0.06, x: 1.3, y: 0.18, size: mid },
  );
  if (team !== null) {
    if (gallery !== null) list.push({ at: Math.max(gallery + vh * 0.2, team - vh * 0.72), x: wide ? 0.955 : 1.3, y: 0.6, size: mid });
    const pad = document.getElementById("touchdown")?.getBoundingClientRect();
    // Down in time to be seen: a little after the pad itself comes into view.
    const down = pad ? pad.top + scrollY - vh * 0.62 : team - vh * 0.2;
    list.push({ at: down - vh * 0.26, x: wide ? 0.62 : 0.6, y: 0.2, size: near }, { at: down, dock: "team" }, { at: 1e7, dock: "team" });
  }
  const end = document.documentElement.scrollHeight - vh;
  return list.map((b) => (b.at < 1e6 && b.at > end - 2 ? { ...b, at: end - 2 } : b)).sort((a, b) => a.at - b.at);
}

const SPARKS = 150;
interface Spark { x: number; y: number; vx: number; vy: number; life: number; span: number; size: number }
const smooth = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp;

const Pilot = () => {
  const { size, invalidate } = useThree();
  const ref = useRef<THREE.Group>(null), body = useRef<THREE.Group>(null), sparks = useRef<THREE.InstancedMesh>(null);
  const thrust = useMemo(() => ({ v: -1.08 }), []);
  const beats = useRef<Beat[]>([]);
  const now = useMemo(() => ({ x: 0, y: 0, size: 30, vx: 0, vy: 0, angle: 0, spin: 0, set: false, docked: true, owed: 0 }), []);
  const pool = useMemo<Spark[]>(() => Array.from({ length: SPARKS }, () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0, span: 1, size: 1 })), []);
  const tmp = useMemo(() => ({ o: new THREE.Object3D(), c: new THREE.Color(), hot: new THREE.Color("#FFE0A6"), warm: new THREE.Color("#FF7A2F"), dim: new THREE.Color("#5A2413"), next: 0 }), []);

  useEffect(() => {
    let raf = 0, timer = 0;
    const measure = () => { beats.current = plot(); };
    // The page grows as pictures and scenes load in.
    const ro = new ResizeObserver(() => { window.clearTimeout(timer); timer = window.setTimeout(measure, 120); });
    ro.observe(document.body);
    measure();
    const tick = () => {
      // Nothing to draw while it stands on its pad out of sight and the sparks are out.
      const away = now.set && now.docked && (now.y < -200 || now.y > innerHeight + 200) && pool.every((s) => s.life <= 0);
      if (!away) invalidate();
      else follow();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); window.clearTimeout(timer); ro.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Where a beat is right now, in window pixels. */
  const place = (b: Beat, out: { x: number; y: number; size: number }) => {
    if (!b.dock) return Object.assign(out, { x: b.x! * size.width, y: b.y! * size.height, size: b.size! });
    if (b.dock === "team") {
      const r = document.getElementById("touchdown")?.getBoundingClientRect();
      if (!r) return Object.assign(out, { x: size.width / 2, y: -300, size: 30 });
      const s = r.width / 3.9;
      return Object.assign(out, { x: r.left + r.width / 2, y: r.top + r.height * 0.42 - s * 1.06, size: s });
    }
    const d = flight.docks[b.dock];
    if (!d) return Object.assign(out, { x: size.width * 0.7, y: size.height * 1.6, size: 30 });
    const r = d.el.getBoundingClientRect();
    if (b.dx === undefined) return Object.assign(out, { x: r.left + d.x, y: r.top + d.y - d.size * (1.06 + flight.hop.v * 2.6), size: d.size });
    return Object.assign(out, { x: r.left + d.x + b.dx * d.size, y: r.top + d.y - b.dy! * d.size, size: d.size });
  };
  const four = useMemo(() => Array.from({ length: 4 }, () => ({ x: 0, y: 0, size: 30 })), []);

  /** Where it should be for this scroll position. `held` is 1 while it stands on something. */
  const aim = () => {
    const list = beats.current;
    if (list.length < 2) return null;
    const y = scrollY;
    let i = list.findIndex((b) => b.at > y) - 1;
    if (i < 0) i = i === -2 ? list.length - 2 : 0;
    const pick = (n: number) => list[clamp(n, 0, list.length - 1)];
    const a = pick(i), b = pick(i + 1);
    [pick(i - 1), a, b, pick(i + 2)].forEach((q, n) => place(q, four[n]));
    const k = clamp((y - a.at) / Math.max(1, b.at - a.at), 0, 1);
    const stands = (q: Beat) => !!q.dock && q.dx === undefined;
    if (stands(a) && a.dock === b.dock) return { ...four[1], held: 1 };
    const spline = (key: "x" | "y") => {
      const [p, q, r, s] = four.map((f) => f[key]);
      return 0.5 * (2 * q + (r - p) * k + (2 * p - 5 * q + 4 * r - s) * k * k + (3 * q - p - 3 * r + s) * k * k * k);
    };
    const held = Math.max(stands(a) ? 1 - smooth(k, 0, 0.22) : 0, stands(b) ? smooth(k, 0.8, 1) : 0);
    return { x: spline("x"), y: spline("y"), size: THREE.MathUtils.lerp(four[1].size, four[2].size, smooth(k, 0, 1)), held };
  };
  /** Keeps up with its pad while there is nothing to draw. */
  const follow = () => {
    const to = aim();
    if (!to) return;
    now.docked = to.held > 0.99;
    Object.assign(now, { x: to.x, y: to.y, size: to.size, vx: 0, vy: 0, angle: 0 });
  };

  const emit = (x: number, y: number, vx: number, vy: number, span: number, s: number) => {
    const p = pool[(tmp.next = (tmp.next + 1) % SPARKS)];
    Object.assign(p, { x, y, vx, vy, life: 1, span, size: s });
  };

  useFrame(({ clock }, delta) => {
    const dt = clamp(delta, 0.001, 0.05), to = aim(), { o, c, hot, warm, dim } = tmp;
    if (!to || !ref.current) return;
    if (!now.set) { Object.assign(now, to, { set: true }); }
    const loose = 1 - to.held;
    const t = clock.elapsedTime;
    const tx = to.x + Math.sin(t * 1.1) * 5 * loose, ty = to.y + Math.sin(t * 1.7) * 7 * loose;
    // Trails its mark in the air, and is fixed to it on the ground.
    const k = 1 - Math.exp((-dt * 7) / Math.max(0.002, loose));
    const px = now.x, py = now.y;
    now.x += (tx - now.x) * k;
    now.y += (ty - now.y) * k;
    now.size += (to.size - now.size) * (1 - Math.exp((-dt * 6) / Math.max(0.01, loose)));
    const ease = 1 - Math.exp(-dt * 9);
    now.vx += ((now.x - px) / dt - now.vx) * ease;
    now.vy += ((now.y - py) / dt - now.vy) * ease;
    const speed = Math.hypot(now.vx, now.vy) * loose, moving = smooth(speed, 60, 260);

    // Nose first when it is going somewhere, upright when it is not.
    const heading = Math.atan2(-now.vx, -now.vy), rest = Math.sin(t * 0.9) * 0.06 * loose - 0.3 * loose;
    const want = to.held > 0.6 ? 0 : moving > 0.02 ? heading : rest;
    const turn = Math.atan2(Math.sin(want - now.angle), Math.cos(want - now.angle));
    now.angle += turn * (1 - Math.exp(-dt * (to.held > 0.6 ? 12 : 2 + moving * 9)));
    now.spin += dt * moving * 2.6;
    if (to.held > 0.9) now.spin += (Math.round(now.spin / 6.2832) * 6.2832 - now.spin) * (1 - Math.exp(-dt * 6));

    const g = ref.current;
    g.position.set(now.x - size.width / 2, size.height / 2 - now.y, 0);
    g.scale.setScalar(now.size);
    g.rotation.z = now.angle;
    body.current!.rotation.y = now.spin + 0.35;
    const hop = to.held > 0.9 ? flight.hop.v : 0;
    const burn = to.held > 0.97 && hop < 0.01 ? -1.08 : clamp(moving * 0.9 + hop * 0.5, 0, 1);
    thrust.v += (burn - thrust.v) * (1 - Math.exp(-dt * 8));

    // Sparks from the tail, and a ring of dust when it lifts off or lands.
    const docked = to.held > 0.97;
    if (docked !== now.docked && now.y > -100 && now.y < size.height + 100) {
      const foot = now.y + now.size * 1.05;
      for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.2832; emit(now.x + Math.cos(a) * now.size * 0.5, foot, Math.cos(a) * now.size * (4 + Math.random() * 3), Math.sin(a) * now.size * 1.1 - now.size * 0.8, 0.6 + Math.random() * 0.4, 1.3); }
    }
    if (docked !== now.docked) document.getElementById("touchdown")?.setAttribute("data-landed", String(docked && scrollY > innerHeight * 3));
    now.docked = docked;
    const back = { x: Math.sin(now.angle), y: Math.cos(now.angle) }; // out of the tail, y down
    now.owed += dt * (docked ? hop * 60 : 16 + moving * 120);
    while (now.owed > 1) {
      now.owed--;
      const away = now.size * (1.7 + Math.random() * 0.5), side = (Math.random() - 0.5) * now.size * 0.34, lag = Math.random();
      emit(now.x + back.x * away - now.vx * dt * lag + back.y * side, now.y + back.y * away - now.vy * dt * lag - back.x * side,
        back.x * now.size * 1.6 + (Math.random() - 0.5) * 26, back.y * now.size * 1.6 + (Math.random() - 0.5) * 26, 0.45 + Math.random() * 0.75, 0.6 + Math.random() * 0.8);
    }
    pool.forEach((s, i) => {
      if (s.life > 0) {
        s.life -= dt / s.span;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 1 - dt * 1.6;
        s.vy *= 1 - dt * 1.6;
      }
      const l = Math.max(0, s.life);
      o.position.set(s.x - size.width / 2, size.height / 2 - s.y, -200);
      // Streaks along the way they fly, so they read as sparks.
      const w = l ? l ** 0.8 * s.size * now.size * 0.3 + 1.5 : 0;
      o.rotation.z = Math.atan2(-s.vy, s.vx);
      o.scale.set(w * (1 + Math.min(1.6, Math.hypot(s.vx, s.vy) / (now.size * 2.2))), w, 1);
      o.updateMatrix();
      sparks.current!.setMatrixAt(i, o.matrix);
      sparks.current!.setColorAt(i, l > 0.7 ? c.lerpColors(warm, hot, (l - 0.7) / 0.3) : c.lerpColors(dim, warm, l / 0.7));
    });
    sparks.current!.instanceMatrix.needsUpdate = true;
    sparks.current!.instanceColor!.needsUpdate = true;
  });

  return (
    <>
      <group ref={ref}>
        {/* The model leans by itself; this stands it straight. */}
        <group ref={body}><group rotation-z={0.42}><Rocket thrust={thrust} /></group></group>
      </group>
      <instancedMesh ref={sparks} args={[undefined, undefined, SPARKS]} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={haloTexture()} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </instancedMesh>
    </>
  );
};

const RocketFlight = () => (
  <div className="pointer-events-none fixed inset-0 z-40" aria-hidden="true">
    <Canvas
      orthographic
      frameloop="demand"
      dpr={[1, 1.5]}
      gl={{ alpha: true, antialias: true, toneMapping: THREE.NeutralToneMapping }}
      camera={{ position: [0, 0, 600], zoom: 1, near: 1, far: 1600 }}
      style={{ pointerEvents: "none" }}
    >
      <Studio />
      <Pilot />
    </Canvas>
  </div>
);

export default RocketFlight;

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { flight, STOPS } from "@/lib/flight";
import { haloTexture, Rocket } from "./models";
import { useDrawing, useSharpness } from "./pace";
import Studio from "./Studio";

/**
 * The rocket that goes down the home page with you. Every section has a landing pad
 * (`data-pad`) in an empty place. It hovers over it while you read, takes off when you
 * scroll away, and comes down on the next section's pad. It never takes a click.
 *
 * It is drawn on a small canvas that is moved about the page. In the air the canvas is
 * fixed to the window; on a pad it is part of the page, and nothing is drawn at all:
 * the bobbing is a CSS animation of the finished picture.
 * So scrolling carries it along like any other element, with no work and no lag.
 */
interface Pad {
  el: HTMLElement;
  /** Middle of the rocket when it hovers here, in page pixels. */
  x: number;
  y: number;
  /** Pixels per rocket unit. The model is about 2.5 units tall. */
  size: number;
  hover: number;
}
interface Place { top: number; end: number; pad: Pad | null }

/** How high it floats, in rocket units: level with the bulb and the rings on their podiums, and higher over the pads that are seen more from above. */
const hoverAt = (stop: string) => (stop === "intro" ? 0.5 : 0.88);

/** Where every section starts, and where its pad is. */
const survey = (): Place[] =>
  STOPS.map((id) => {
    const section = document.getElementById(id)?.getBoundingClientRect();
    const top = (section?.top ?? Infinity) + scrollY, end = top + (section?.height ?? 0);
    // A section may have one pad for phones and one for wide screens. Only the one on show counts.
    const el = [...document.querySelectorAll<HTMLElement>(`[data-pad="${id}"]`)].find((p) => p.offsetWidth);
    const r = el?.getBoundingClientRect();
    if (!el || !r) return { top, end, pad: null };
    const size = r.width / 3.9, hover = hoverAt(id);
    return { top, end, pad: { el, x: r.left + r.width / 2, y: r.top + scrollY + r.height * 0.42 - size * (1.06 + hover), size, hover } };
  });

const SPARKS = 90;
/** How far over a pad it lines up before coming straight down, in rocket units. */
const ABOVE = 1.2;
const smooth = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp;

/** Eases towards a goal that may itself be moving, without ever jerking. */
function chase(at: number, to: number, v: number, time: number, dt: number): [number, number] {
  const w = 2 / time, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const d = at - to, k = (v + w * d) * dt;
  return [to + (d + k) * e, (v - w * k) * e];
}

const Pilot = ({ shell, float, box }: { shell: RefObject<HTMLDivElement>; float: RefObject<HTMLDivElement>; box: number }) => {
  const { start: wake, stop } = useDrawing({ small: true }), dpr = useThree((s) => s.viewport.dpr);
  const ref = useRef<THREE.Group>(null), body = useRef<THREE.Group>(null), sparks = useRef<THREE.InstancedMesh>(null);
  const thrust = useMemo(() => ({ v: -1.25 }), []);
  const map = useRef<Place[]>([]), read = useRef(0);
  const me = useMemo(() => ({
    /** `away` is out of sight above the page. `land` and `rest` are in page pixels, `air` in window pixels. */
    mode: "away" as "away" | "air" | "land" | "rest",
    stop: 0, x: 0, y: 0, vx: 0, vy: 0, size: 30, angle: 0, spin: 0,
    boost: 0, hop: 0, phase: 0, owed: 0,
    scroll: 0, flow: 0, moved: 0, run: 0, seen: 0,
  }), []);
  const pool = useMemo(() => Array.from({ length: SPARKS }, () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0, span: 1, size: 1 })), []);
  const tmp = useMemo(() => ({ o: new THREE.Object3D(), c: new THREE.Color(), hot: new THREE.Color("#FFE0A6"), warm: new THREE.Color("#FF7A2F"), dim: new THREE.Color("#5A2413"), next: 0 }), []);

  const emit = (x: number, y: number, vx: number, vy: number, span: number, size: number) =>
    Object.assign(pool[(tmp.next = (tmp.next + 1) % SPARKS)], { x, y, vx, vy, life: 1, span, size });
  const dust = () => {
    const down = 1.05 + (map.current[me.stop]?.pad?.hover ?? 0);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * 6.2832, s = me.size;
      emit(me.x + Math.cos(a) * s * 0.5, me.y + s * down, Math.cos(a) * s * (3 + Math.random() * 2.4), Math.sin(a) * s - s * 0.7, 0.5 + Math.random() * 0.35, 1.2);
    }
  };
  const light = (on: boolean) => {
    map.current[me.stop]?.pad?.el.setAttribute("data-landed", String(on));
    const el = float.current!;
    // Takes off from wherever it had bobbed to.
    if (!on && el.classList.contains("hovering")) {
      const at = new DOMMatrix(getComputedStyle(el).transform);
      me.y += at.f;
      me.angle -= Math.atan2(at.b, at.a);
    }
    el.style.setProperty("--bob", `${(me.size * 0.1).toFixed(1)}px`);
    el.classList.toggle("hovering", on);
  };
  /** Page pixels to window pixels, or back. */
  const shift = (by: number) => { me.y += by; pool.forEach((s) => { s.y += by; }); };

  const measure = () => {
    read.current = performance.now();
    map.current = survey();
    const pad = map.current[me.stop].pad;
    if (me.mode === "rest" && pad) Object.assign(me, { x: pad.x, y: pad.y, size: pad.size });
  };
  /** A pad can move without the page changing height, so its place is checked again on the way there. */
  const recheck = () => { if (performance.now() - read.current > 250) measure(); };

  const head = (stop: number) => {
    if (stop === me.stop) return;
    const grounded = me.mode === "rest" || me.mode === "land";
    if (grounded) {
      if (me.mode === "rest") { light(false); dust(); me.boost = 0.32; }
      shift(-scrollY);
    }
    if (me.mode === "away") { me.x = innerWidth * 0.7; me.y = -me.size * 2; me.vx = me.vy = me.boost = 0; }
    // Left behind on a pad that has scrolled off: it joins you at the edge of the screen.
    const edge = me.size * 2.2, y = clamp(me.y, -edge, innerHeight + edge);
    if (y !== me.y) { me.y = y; me.boost = 0; pool.forEach((s) => { s.life = 0; }); }
    me.hop = 0;
    me.stop = stop;
    me.mode = "air";
    wake();
  };

  useEffect(() => {
    /** Leaves for the next section as soon as it starts to take over the screen, in either direction. */
    const choose = (line: number) => {
      const y = scrollY + innerHeight * line;
      let stop = 0;
      map.current.forEach((p, i) => { if (p.top <= y) stop = i; });
      // A short section can share the screen with its neighbour. Stay while all of it can still be seen.
      const slack = innerHeight * 0.1;
      const whole = (i: number) => i > 0 && map.current[i].top > scrollY - slack && map.current[i].end < scrollY + innerHeight + slack;
      if (whole(me.stop)) return;
      head(whole(stop - 1) ? stop - 1 : stop);
    };
    const onScroll = () => {
      const d = scrollY - me.seen;
      me.seen = scrollY;
      me.moved = performance.now();
      recheck();
      me.run = d * me.run < 0 ? d : me.run + d;
      if (Math.abs(me.run) > 24) choose(me.run > 0 ? 0.7 : 0.3);
    };
    const remeasure = () => { measure(); wake(); };
    // Fires as the page changes height, before it is painted, so it moves together with its pad.
    const ro = new ResizeObserver(remeasure);
    ro.observe(document.body);
    me.seen = me.scroll = scrollY;
    remeasure();
    choose(0.5);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", remeasure);
    flight.hop = () => { if (me.mode === "rest" && !me.hop) { me.hop = 0.001; dust(); wake(); } };
    return () => { ro.disconnect(); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", remeasure); flight.hop = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A canvas is wiped when its size changes, even while the rocket rests.
  useEffect(() => wake(), [dpr, wake]);

  useFrame((_, delta) => {
    const dt = clamp(delta, 0.001, 0.04), { o, c, hot, warm, dim } = tmp;
    const w = innerWidth, h = innerHeight, now = scrollY, moved = now - me.scroll;
    me.scroll = now;
    me.flow += (moved / dt - me.flow) * (1 - Math.exp(-dt * 8));
    const still = performance.now() - me.moved;
    if (me.mode === "air" || me.mode === "land") recheck();
    let pad = map.current[me.stop]?.pad ?? null, upright = 1, lift = 0;

    if (me.mode === "air") {
      // The page slides by underneath, and takes the sparks with it.
      pool.forEach((s) => { s.y -= moved; });
      const shown = (p: Pad) => p.y - now - p.size * 1.5 > 50 && p.y - now + p.size * 1.3 < h;
      let clear = !!pad && shown(pad);
      // Stopped between two sections: go to whichever pad can be seen.
      if (pad && !clear && still > 350) {
        const other = map.current.findIndex((p) => p.pad && shown(p.pad));
        if (other > 0) { me.stop = other; pad = map.current[other].pad; clear = true; }
      }
      me.phase += dt;
      me.boost -= dt;
      let gx: number, gy: number, time = 0.36;
      const settling = clear || still > 260;
      if (me.boost > 0) { gx = me.x; gy = me.y - me.size * 3.4; time = 0.3; }
      else if (!pad) { gx = w * 0.72; gy = -me.size * 5; }
      else if (settling) { gx = pad.x; gy = pad.y - now - pad.size * ABOVE; }
      else { gx = w * (0.5 + 0.3 * Math.sin(me.phase * 1.3 + 0.8)); gy = h * (0.44 + 0.14 * Math.sin(me.phase * 2.1)); time = 0.5; }
      [me.x, me.vx] = chase(me.x, gx, me.vx, time, dt);
      [me.y, me.vy] = chase(me.y, gy, me.vy, time, dt);
      if (pad) me.size += (pad.size - me.size) * (1 - Math.exp(-dt * 3));
      const gap = Math.hypot(gx - me.x, gy - me.y);
      upright = pad && settling && me.boost <= 0 ? 1 - smooth(gap, me.size * 0.8, me.size * 3.2) : me.boost > 0 ? 1 : 0;

      const out = me.y < -me.size * 2 || me.y > h + me.size * 2;
      if (!pad) { if (me.y < -me.size * 2.4) me.mode = "away"; }
      else if (settling && out && still > 260) { Object.assign(me, { mode: "rest", x: pad.x, y: pad.y, size: pad.size, vx: 0, vy: 0, angle: 0 }); light(true); }
      else if (settling && me.boost <= 0 && gap < me.size * 0.5 && Math.abs(me.flow) < 260) { shift(now); me.vy += me.flow; me.mode = "land"; }
    } else if (me.mode === "land" && pad) {
      [me.x, me.vx] = chase(me.x, pad.x, me.vx, 0.16, dt);
      [me.y, me.vy] = chase(me.y, pad.y, me.vy, 0.24, dt);
      me.size += (pad.size - me.size) * (1 - Math.exp(-dt * 9));
      if (Math.abs(me.y - pad.y) < 0.8 && Math.abs(me.x - pad.x) < 0.8) {
        Object.assign(me, { mode: "rest", x: pad.x, y: pad.y, size: pad.size, vx: 0, vy: 0 });
        light(true);
        dust();
      }
    } else if (me.mode === "rest" && me.hop) {
      me.hop += dt / 1.7;
      if (me.hop >= 1) { me.hop = 0; dust(); }
      lift = Math.sin(me.hop * Math.PI) ** 1.4 * me.size * 1.5;
    }

    // Nose first along its way over the page, upright to take off and land.
    const vx = me.vx, vy = me.vy + (me.mode === "air" ? me.flow : 0), speed = Math.hypot(vx, vy);
    const cruise = me.mode === "air" ? smooth(speed, 50, 280) * (1 - upright) : 0;
    const want = Math.atan2(-vx, -vy) * cruise;
    const turn = Math.atan2(Math.sin(want - me.angle), Math.cos(want - me.angle));
    me.angle += turn * (1 - Math.exp(-dt * (me.mode === "air" ? 7 : 12)));
    me.spin += dt * cruise * 2.4;
    if (cruise < 0.05) me.spin += (Math.round(me.spin / 6.2832) * 6.2832 - me.spin) * (1 - Math.exp(-dt * 6));
    const burn = me.mode === "rest" ? (me.hop ? 0.3 : -1.25) : me.boost > 0 ? 0.9 : 0.1 + cruise * 0.7;
    thrust.v += (burn - thrust.v) * (1 - Math.exp(-dt * 9));

    // ── The canvas goes to the rocket ──
    const y = me.y - lift, half = box / 2, el = shell.current!;
    el.style.position = me.mode === "air" ? "fixed" : "absolute";
    el.style.visibility = me.mode === "away" ? "hidden" : "visible";
    el.style.transform = `translate3d(${(me.x - half).toFixed(2)}px, ${(y - half).toFixed(2)}px, 0)`;
    ref.current!.scale.setScalar(me.size);
    ref.current!.rotation.z = me.angle;
    body.current!.rotation.y = me.spin + 0.35;

    // ── Sparks from the tail ──
    const bx = Math.sin(me.angle), by = Math.cos(me.angle);
    me.owed += dt * (me.mode === "rest" ? (me.hop ? 34 : 0) : me.mode === "away" ? 0 : 22 + cruise * 62);
    while (me.owed > 1) {
      me.owed--;
      const back = me.size * (1.6 + Math.random() * 0.5), side = (Math.random() - 0.5) * me.size * 0.34;
      emit(me.x + bx * back + by * side, y + by * back - bx * side, bx * me.size * 1.8 + (Math.random() - 0.5) * 24, by * me.size * 1.8 + (Math.random() - 0.5) * 24, 0.35 + Math.random() * 0.45, 0.6 + Math.random() * 0.8);
    }
    let alive = false;
    pool.forEach((s, i) => {
      if (s.life > 0) {
        s.life -= dt / s.span;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 1 - dt * 1.6;
        s.vy *= 1 - dt * 1.6;
        alive = true;
      }
      const l = Math.max(0, s.life), px = s.x - me.x, py = y - s.y;
      // Gone before they reach the edge of the canvas, so it never shows.
      const near = 1 - smooth(Math.max(Math.abs(px), Math.abs(py)) / half, 0.6, 0.94);
      const width = l ? (l ** 0.8 * s.size * me.size * 0.3 + 1.2) * near : 0;
      o.position.set(px, py, -200);
      o.rotation.z = Math.atan2(-s.vy, s.vx);
      o.scale.set(width * (1 + Math.min(1.6, Math.hypot(s.vx, s.vy) / (me.size * 2.2))), width, 1);
      o.updateMatrix();
      sparks.current!.setMatrixAt(i, o.matrix);
      sparks.current!.setColorAt(i, l > 0.7 ? c.lerpColors(warm, hot, (l - 0.7) / 0.3) : c.lerpColors(dim, warm, l / 0.7));
    });
    sparks.current!.instanceMatrix.needsUpdate = true;
    sparks.current!.instanceColor!.needsUpdate = true;

    // Standing still with nothing left to burn: stop drawing until it is needed again.
    const asleep = me.mode === "away" || (me.mode === "rest" && !me.hop && !alive && thrust.v < -1.23 && Math.abs(turn) < 0.002);
    if (asleep) stop();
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

const RocketFlight = () => {
  const shell = useRef<HTMLDivElement>(null), float = useRef<HTMLDivElement>(null);
  // Room for the rocket at its largest, its flame and a tail of sparks.
  const box = useMemo(() => (innerWidth >= 1024 ? 460 : 220), []), dpr = useSharpness(2);
  return (
    // Clipped, so the canvas can stand near the page's edge without making it scroll sideways.
    <div className="pointer-events-none absolute inset-0 z-40 overflow-clip" aria-hidden="true">
      <div ref={shell} className="left-0 top-0 will-change-transform" style={{ position: "absolute", width: box, height: box, visibility: "hidden" }}>
        <div ref={float} className="h-full w-full">
          <Canvas
            orthographic
            frameloop="never"
            dpr={dpr}
            resize={{ scroll: false }}
            gl={{ alpha: true, antialias: true, toneMapping: THREE.NeutralToneMapping }}
            camera={{ position: [0, 0, 600], zoom: 1, near: 1, far: 1600 }}
            style={{ pointerEvents: "none" }}
          >
            <Studio />
            <Pilot shell={shell} float={float} box={box} />
          </Canvas>
        </div>
      </div>
    </div>
  );
};

export default RocketFlight;

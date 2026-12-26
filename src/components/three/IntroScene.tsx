import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { gsap } from "gsap";
import type { Board, Letter, Mark, Player } from "@/components/intro/sos";
import type { IgnoMove } from "./ignoRig";
import Studio from "./Studio";
import { Draw, useSharpness } from "./pace";
import { usePointer, Warm } from "./stage";
import { useIgno } from "./useIgno";
import { Drifting } from "./world/Drifting";
import { Halo, isle } from "./world/isle";
import { boulder, createLava, lavaRock, layCracks, seeded } from "./world/rock";

/** Everything here is laid out from the page itself, in pixels. This many make one unit in 3D. */
const U = 60;
/** Igno's height, flame and all, in his own units. */
const TALL = 5.4;
/** Tips flat things towards the viewer, so their tops can be seen. */
const TILT = 0.2;
/** The match, as a share of the board. */
const LONG = 0.64;
/** Igno stands in front of everything else. */
const FRONT = 3;

export interface IntroHandle {
  /** Igno runs in with the programs on a rope. Calls back once they are in place. */
  tow: (done: () => void) => void;
  /** Straight to the end of it. */
  skip: () => void;
  react: (move: IgnoMove) => void;
}

interface Props {
  handle: MutableRefObject<IntroHandle | null>;
  /** What the canvas lies over. */
  area: RefObject<HTMLElement>;
  /** Where the programs belong, and the part of it that slides, with the ring the rope is hooked to. */
  panel: RefObject<HTMLElement>;
  slider: RefObject<HTMLElement>;
  /** The nine squares' frame. */
  board: RefObject<HTMLElement>;
  marks: Board;
  line: number[] | null;
  winner: Player | null;
  /** Igno has finished writing. */
  onWritten: () => void;
  /** The programs are in place, so the board and its rock may come up. */
  shown: boolean;
  /** Igno may come to his place by the board. */
  called: boolean;
  /** He is already there. */
  home: boolean;
  calm: boolean;
}

interface Layout {
  w: number; h: number;
  panel: { x: number; end: number };
  /** The last program's ring, which the rope is hooked to. */
  ring: { x: number; y: number };
  board: { x: number; y: number; s: number };
  cells: { x: number; y: number; s: number }[];
  /** Clear space between the page's edge and its content. */
  margin: number;
}

/* ── Letters ───────────────────────────────────────────────── */

const STEPS = 56, SIDES = 8;
const PATHS: Record<Letter, THREE.CatmullRomCurve3> = {
  S: new THREE.CatmullRomCurve3([[0.26, 0.27], [0.1, 0.4], [-0.13, 0.39], [-0.26, 0.23], [-0.14, 0.06], [0.13, -0.06], [0.26, -0.23], [0.13, -0.39], [-0.1, -0.4], [-0.27, -0.27]].map(([x, y]) => new THREE.Vector3(x, y, 0))),
  O: new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => {
    const a = Math.PI / 2 + (i / 24) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(a) * 0.28, Math.sin(a) * 0.39, 0);
  })),
};
const TINT: Record<Player, string> = { you: "#D9F3F2", igno: "#FF8A3A" };

const Stroke = ({ mark, ink, at, size }: { mark: Mark; ink: { v: number }; at: [number, number]; size: number }) => {
  const geo = useMemo(() => new THREE.TubeGeometry(PATHS[mark.letter], STEPS, 0.062, SIDES), [mark.letter]);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const tone = useMemo(() => ({ hot: new THREE.Color("#FFF1CF"), cool: new THREE.Color(TINT[mark.by]) }), [mark.by]);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame((_, dt) => {
    geo.setDrawRange(0, Math.round(ink.v * STEPS) * SIDES * 6);
    // White hot while it is being written, then it settles.
    if (ink.v < 1) mat.current!.color.copy(tone.hot);
    else mat.current!.color.lerp(tone.cool, 1 - Math.exp(-dt * 4));
  });
  return (
    <group position={[at[0], at[1], 0.5]} scale={size}>
      <mesh geometry={geo}><meshBasicMaterial ref={mat} toneMapped={false} /></mesh>
      {mark.by === "igno" && <Halo position={[0, 0, -0.1]} scale={1.5} opacity={0.24} />}
    </group>
  );
};

/** Burns through the three letters that won. */
const Strike = ({ from, to, calm }: { from: [number, number]; to: [number, number]; calm: boolean }) => {
  const k = useMemo(() => ({ v: calm ? 1 : 0 }), [calm]), ref = useRef<THREE.Group>(null);
  useEffect(() => { const t = gsap.to(k, { v: 1, duration: 0.5, delay: 0.15, ease: "power2.out" }); return () => { t.kill(); }; }, [k]);
  const dx = to[0] - from[0], dy = to[1] - from[1], long = Math.hypot(dx, dy) + 0.7;
  useFrame(() => { ref.current!.scale.x = Math.max(0.001, k.v); });
  return (
    <group position={[(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 0.75]} rotation-z={Math.atan2(dy, dx)}>
      <group ref={ref}>
        <mesh rotation-z={Math.PI / 2}><capsuleGeometry args={[0.045, long, 4, 10]} /><meshBasicMaterial color="#FFD08A" toneMapped={false} /></mesh>
        <Halo scale={[long * 1.25, 0.9, 1]} opacity={0.5} />
      </group>
    </group>
  );
};

/* ── The set ───────────────────────────────────────────────── */

/** A rough-edged slab of stone, one unit wide. */
function slabShape() {
  const rand = seeded(19), s = new THREE.Shape(), n = 7, pts: [number, number][] = [];
  for (let side = 0; side < 4; side++) for (let i = 0; i < n; i++) {
    const a = i / n - 0.5, out = 0.5 - rand() * 0.028 - (i === 0 ? 0.03 : 0), along = a + (i ? (rand() - 0.5) * 0.06 : 0.02);
    pts.push(([[along, out], [out, -along], [-along, -out], [-out, along]] as [number, number][])[side]);
  }
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return layCracks(new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.02, bevelSegments: 1 }).translate(0, 0, -0.14), 0.62);
}
const plate = () => {
  const s = new THREE.Shape(), h = 0.5, r = 0.13;
  s.moveTo(-h + r, -h).lineTo(h - r, -h).absarc(h - r, -h + r, r, -Math.PI / 2, 0, false).lineTo(h, h - r).absarc(h - r, h - r, r, 0, Math.PI / 2, false)
    .lineTo(-h + r, h).absarc(-h + r, h - r, r, Math.PI / 2, Math.PI, false).lineTo(-h, -h + r).absarc(-h + r, -h + r, r, Math.PI, Math.PI * 1.5, false);
  return new THREE.ShapeGeometry(s, 6);
};

/** Points a unit-high cylinder from a to b. */
const span = (() => {
  const d = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  return (o: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) => {
    d.subVectors(b, a);
    o.position.addVectors(a, b).multiplyScalar(0.5);
    o.scale.y = Math.max(0.001, d.length());
    o.quaternion.setFromUnitVectors(up, d.normalize());
  };
})();

const Set = ({ active, onReady, handle, area, panel, slider, board, marks, line, winner, onWritten, shown, called, home, calm }: Props & { active: boolean; onReady: () => void }) => {
  const { camera, size } = useThree();
  const rig = useIgno(), pointer = usePointer();
  const [at, setAt] = useState<Layout | null>(null);
  const layout = useRef(at);
  layout.current = at;

  const lava = useMemo(() => { const l = createLava(); l.uFront.value = 1e3; l.uHeat.value = 0.8; return l; }, []);
  const [island, slab, square, stones] = useMemo(() => [isle(12), slabShape(), plate(), [11, 23, 37].map((s) => boulder(s, { crackScale: 0.2 }))], []);
  const [ground, stone, slabMat] = useMemo(() => [lavaRock(lava, { color: "#17414E", amount: 0.55, glow: 1.1 }), lavaRock(lava, { color: "#15404D", amount: 0.5 }), lavaRock(lava, { color: "#2A6474", amount: 0.42, glow: 0.9 })], [lava]);

  const me = useMemo(() => ({
    phase: (home ? "home" : "out") as "out" | "tow" | "leap" | "home",
    /** How far right of its place the panel still is, and how far ahead of it Igno runs. Pixels. */
    off: 0, lead: 0, rope: 0,
    k: 0, from: { x: 0, y: 0 }, x: 0,
    /** The burning match: how far its tip has gone from its resting place towards the square. */
    reach: 0, cell: 0,
    /** The board and its rock: 0 is below the page, 1 is in place. */
    up: home || shown ? 1 : 0,
  }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const jolt = useMemo(() => ({ v: 0 }), []), heat = useMemo(() => ({ v: 0 }), []);
  const ink = useRef<{ mark: Mark; v: number }[]>([]);
  const jobs = useRef<gsap.core.Animation[]>([]);
  const body = useRef<THREE.Group>(null), base = useRef<THREE.Group>(null), rope = useRef<THREE.Mesh>(null), hook = useRef<THREE.Group>(null), match = useRef<THREE.Mesh>(null), flame = useRef<THREE.Group>(null);

  /* ── Where things are on the page ── */
  const measure = useCallback(() => {
    const a = area.current?.getBoundingClientRect(), p = panel.current?.getBoundingClientRect(), b = board.current?.getBoundingClientRect(), list = slider.current?.querySelector("ul")?.getBoundingClientRect(), last = [...(slider.current?.querySelectorAll("[data-ring]") ?? [])].pop()?.getBoundingClientRect();
    if (!a || !p || !b || !list || !last || !a.width) return;
    const wrap = panel.current!.closest<HTMLElement>(".wrap")!, pad = parseFloat(getComputedStyle(wrap).paddingLeft);
    const next: Layout = {
      w: a.width, h: a.height,
      panel: { x: p.left - a.left, end: list.bottom - a.top },
      // From the panel's edge rather than the page's: the panel stays put while its contents slide.
      ring: { x: last.left - list.left, y: last.top - a.top + last.height / 2 },
      board: { x: b.left - a.left, y: b.top - a.top, s: b.width },
      cells: [...board.current!.querySelectorAll("button")].map((el) => { const r = el.getBoundingClientRect(); return { x: r.left - a.left + r.width / 2, y: r.top - a.top + r.height / 2, s: r.width }; }),
      margin: wrap.getBoundingClientRect().left + pad - a.left,
    };
    setAt((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
  }, [area, panel, slider, board]);
  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    [area, panel, board].forEach((r) => r.current && ro.observe(r.current));
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [measure, area, panel, board, size]);

  const X = (px: number) => (px - (at?.w ?? 0) / 2) / U, Y = (px: number) => ((at?.h ?? 0) / 2 - px) / U;
  /** Igno's size, and where his feet go beside the board. */
  const scale = at ? (at.board.s * 0.95) / (TALL * U) : 0.6;
  const perch = at ? { x: at.board.x - at.board.s * 0.4, y: at.board.y + at.board.s + 7 } : { x: 0, y: 0 };

  useLayoutEffect(() => {
    const cam = camera as THREE.OrthographicCamera;
    cam.zoom = U;
    cam.updateProjectionMatrix();
  }, [camera, size]);

  /* ── The pull ── */
  const slide = useCallback((px: number) => {
    if (slider.current) slider.current.style.transform = px ? `translate3d(${px.toFixed(1)}px, 0, 0)` : "";
  }, [slider]);
  const settle = useCallback(() => {
    Object.assign(rig.pose, { run: 0, tow: 0, y: 0, flip: 0, squash: 1, turn: 0 });
    Object.assign(me, { phase: "home", rope: 0, off: 0, k: 0 });
    slide(0);
  }, [me, rig, slide]);

  /** Over to the board in one jump. He lands hard enough to shake the rocks. */
  const leap = useCallback((from: { x: number; y: number }) => {
    const p = rig.pose;
    Object.assign(me, { phase: "leap", k: 0, from });
    const t = gsap.timeline();
    t.to(p, { squash: 0.78, tow: 0, run: 0, duration: 0.12, ease: "power2.out" })
      .to(me, { rope: 0, duration: 0.15 }, 0)
      .to(me, { k: 1, duration: 0.68, ease: "sine.inOut" })
      .to(p, { squash: 1.08, armsUp: 0.7, duration: 0.2 }, "<")
      .to(p, { flip: -Math.PI * 2, duration: 0.6, ease: "sine.inOut" }, "<0.05")
      .to(p, { turn: 0, duration: 0.4 }, "<")
      .set(p, { flip: 0 })
      .call(() => { jolt.v++; me.phase = "home"; })
      .fromTo(heat, { v: 1 }, { v: 0, duration: 1.6, ease: "power2.out", immediateRender: false })
      .to(p, { squash: 0.74, armsUp: 0, duration: 0.08 }, "<")
      .to(p, { squash: 1, duration: 0.6, ease: "elastic.out(1, 0.45)" })
      .call(() => { rig.play("wave"); }, [], "<0.35");
    jobs.current.push(t);
  }, [me, rig, jolt, heat]);

  useEffect(() => {
    const stop = () => { jobs.current.forEach((j) => j.kill()); jobs.current = []; };
    handle.current = {
      tow: (done) => {
        const l = layout.current;
        if (!l || me.phase !== "out") return done();
        const p = rig.pose, lead = l.board.s * 0.52, room = l.panel.x > l.board.s;
        Object.assign(me, { phase: "tow", lead, rope: 1, off: l.w - l.panel.x + lead + 60 });
        Object.assign(p, { run: 1, tow: 1, turn: -1.3 });
        slide(me.off);
        const t = gsap.timeline();
        t.to(me, { off: 0, duration: 1.25, ease: "power2.out", onUpdate: () => slide(me.off) });
        if (room) t.to(p, { run: 0.25, duration: 0.45, ease: "power2.in" }, 0.8).call(() => { done(); leap({ x: l.panel.x - lead, y: l.panel.end }); });
        // No room beside the panel on a phone: he runs on out of sight, and turns up at the board later.
        else t.to(me, { rope: 0, duration: 0.2 }).to(me, { lead: lead + l.board.s, duration: 0.3, ease: "power1.in" }, "<").call(() => { Object.assign(p, { run: 0, tow: 0 }); me.phase = "out"; done(); });
        jobs.current.push(t);
      },
      skip: () => {
        if (me.phase === "tow" || me.phase === "leap") { stop(); settle(); }
      },
      react: (move) => { if (me.phase === "home" && !me.reach) rig.play(move); },
    };
    return () => { handle.current = null; };
  }, [handle, me, rig, leap, settle, slide]);
  useEffect(() => () => { jobs.current.forEach((j) => j.kill()); rig.stop(); }, [rig]);

  // Until the programs have gone past, the board would only be in their way. It is up just before he lands on it.
  useEffect(() => {
    if (!shown || me.up === 1) return;
    if (calm) { me.up = 1; return; }
    const t = gsap.to(me, { up: 1, duration: 0.72, ease: "power3.out" });
    return () => { t.kill(); };
  }, [shown, calm, me]);

  // Not pulled in by him, or on a phone: he jumps in from the side when you get to the board.
  useEffect(() => {
    if (!called || me.phase !== "out" || !at) return;
    if (calm) settle();
    else leap({ x: at.w + 90, y: perch.y - at.board.s * 0.2 });
  }, [called, at, calm]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Writing ── */
  ink.current = marks.map((m, i) => (!m ? { mark: null as unknown as Mark, v: 0 } : ink.current[i]?.mark === m ? ink.current[i] : { mark: m, v: 0 }));
  useEffect(() => {
    // Already playing before he has arrived: no more waiting for him.
    if (me.phase !== "home" && marks.some(Boolean)) { jobs.current.forEach((j) => j.kill()); jobs.current = []; settle(); }
    marks.forEach((m, i) => {
      const job = ink.current[i];
      if (!m || job.v > 0) return;
      if (calm) { job.v = 1; if (m.by === "igno") jobs.current.push(gsap.delayedCall(0.5, onWritten)); return; }
      job.v = 0.001;
      if (m.by === "you") { jobs.current.push(gsap.to(job, { v: 1, duration: 0.38, ease: "power1.inOut" })); return; }
      rig.stop();
      Object.assign(rig.pose, { y: 0, flip: 0, roll: 0, squash: 1, armsUp: 0, wave: 0, shock: 0, turn: 0 });
      me.cell = i;
      jobs.current.push(gsap.timeline({ delay: 0.35 })
        .to(me, { reach: 1, duration: 0.38, ease: "power2.inOut" })
        .to(job, { v: 1, duration: 0.7, ease: "sine.inOut" })
        .call(onWritten)
        .to(me, { reach: 0, duration: 0.42, ease: "power2.inOut" }));
    });
  }, [marks, calm, me, rig, onWritten, settle]);

  useEffect(() => {
    if (!winner) return;
    const t = gsap.delayedCall(calm ? 0 : 0.55, () => {
      if (calm) return;
      if (winner === "igno") { jolt.v++; gsap.fromTo(heat, { v: 1 }, { v: 0, duration: 1.8 }); }
      rig.play(winner === "igno" ? "spin" : "dizzy");
    });
    return () => { t.kill(); };
  }, [winner, calm, rig, jolt, heat]);

  /* ── Every frame ── */
  const v = useMemo(() => ({ hand: new THREE.Vector3(), other: new THREE.Vector3(), tip: new THREE.Vector3(), rest: new THREE.Vector3(), goal: new THREE.Vector3() }), []);
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05), p = rig.pose, igno = body.current!;
    lava.uTime.value = calm ? 0 : clock.elapsedTime;
    lava.uHeat.value = 0.8 + heat.v * 0.7;
    if (!at) return;
    const unit = at.board.s / U;
    base.current!.position.y = ((me.up - 1) * (at.h - at.board.y + at.board.s * 0.3)) / U;

    let x = perch.x, y = perch.y;
    if (me.phase === "tow") { x = at.panel.x + me.off - me.lead; y = at.panel.end; }
    if (me.phase === "leap") {
      x = THREE.MathUtils.lerp(me.from.x, perch.x, me.k);
      y = THREE.MathUtils.lerp(me.from.y, perch.y, me.k) - Math.sin(me.k * Math.PI) * at.board.s * 0.7;
    }
    // Kept out of sight rather than hidden: a hidden thing is only made ready when it first shows, which stops the page.
    if (me.phase === "out") x = at.w + at.board.s * 3;

    // The square he is writing in, and the point his match has got to.
    const cell = at.cells[me.cell], job = ink.current[me.cell];
    if (cell) {
      PATHS[job?.mark?.letter ?? "S"].getPoint(job?.v ?? 0, v.goal).multiplyScalar(cell.s / U);
      v.goal.x += X(cell.x);
      v.goal.y += Y(cell.y);
      v.goal.z = 0.9;
    }
    // Close enough for his arm and the match to reach, and no closer.
    const arm = 0.88 * scale + LONG * unit, shoulder = Y(perch.y) + 1.37 * scale;
    const rise = v.goal.y - shoulder, near = v.goal.x - Math.sqrt(Math.max(0.05, arm * arm * 0.92 - rise * rise)) - 0.5 * scale;
    const step = me.phase === "home" ? Math.max(0, near - X(perch.x)) * me.reach : 0;
    p.point = me.phase === "home" ? Math.max(me.reach, 0.55 * (1 - Math.max(p.wave, p.armsUp, p.shock))) : 0;
    p.aim = THREE.MathUtils.lerp(0.95, Math.atan2(v.goal.x - (X(perch.x) + step + 0.5 * scale), -rise), me.reach);

    const busy = me.reach > 0.05;
    rig.look.set(busy ? 0.75 : pointer.current.x - 0.4, busy ? THREE.MathUtils.clamp(rise / unit, -0.4, 0.7) : pointer.current.y);
    rig.shadow.visible = me.phase === "home";
    rig.update(dt);
    igno.position.set(X(x) + step, Y(y) + Math.sin(me.reach * Math.PI) * 0.12, FRONT);
    igno.updateMatrixWorld(true);
    igno.localToWorld(rig.hand(1, v.hand));

    // The rope: from both hands to the edge of the panel.
    const pulling = me.rope > 0.01;
    if (!pulling) { rope.current!.scale.setScalar(0.0001); hook.current!.scale.setScalar(0.0001); }
    else {
      rope.current!.scale.set(1, 1, 1);
      igno.localToWorld(rig.hand(0, v.other)).add(v.hand).multiplyScalar(0.5);
      v.goal.set(X(at.panel.x + at.ring.x + me.off - 3), Y(at.ring.y), FRONT - 1);
      v.other.z = v.goal.z;
      span(rope.current!, v.other, v.goal);
      (rope.current!.material as THREE.MeshBasicMaterial).opacity = me.rope;
      hook.current!.position.copy(v.goal);
      hook.current!.scale.setScalar(me.rope);
    }

    // The match: upright in his hand until there is something to write.
    const lit = me.phase === "home";
    if (!lit) { match.current!.scale.setScalar(0.0001); flame.current!.scale.setScalar(0.0001); }
    else {
      const long = LONG * unit;
      match.current!.scale.set(1, 1, 1);
      v.rest.set(v.hand.x + long * 0.2, v.hand.y + long * 0.97, v.hand.z);
      if (me.reach > 0) {
        v.tip.lerpVectors(v.rest, v.goal, me.reach);
        // Swings round at its own length rather than stretching.
        v.tip.sub(v.hand).setLength(THREE.MathUtils.lerp(long, v.goal.distanceTo(v.hand), me.reach)).add(v.hand);
      } else v.tip.copy(v.rest);
      span(match.current!, v.hand, v.tip);
      flame.current!.position.copy(v.tip);
      flame.current!.scale.setScalar(unit * (0.2 + me.reach * 0.05) * (1 + (calm ? 0 : Math.sin(clock.elapsedTime * 17) * 0.09)));
    }
  });

  if (!at) return <group ref={body}><group ref={base} /><mesh ref={rope} /><group ref={hook} /><mesh ref={match} /><group ref={flame} /></group>;

  /* ── Stones at the page's edges. As big as the empty space allows, so they never touch the words. ── */
  const wide = at.w >= 1024, clear = at.margin - 12;
  const rocks: { x: number; y: number; r: number }[] = wide
    ? ([[-1, 0.33, 1], [-1, 0.8, 0.62], [1, 0.2, 0.74], [1, 0.62, 0.5]] as const).map(([side, y, k]) => {
        const r = Math.min(105, Math.max(26, clear / 0.86)) * k, inset = Math.min(clear - r * 1.02, r * 0.3);
        return { x: side < 0 ? inset : at.w - inset, y: at.h * y, r };
      })
    : [{ x: at.w + 10, y: at.board.y - at.board.s * 0.62, r: 28 }, { x: 4, y: at.board.y + at.board.s * 1.52, r: 22 }];
  const left = perch.x - at.board.s * 0.3, right = at.board.x + at.board.s + 8, unit = at.board.s / U;
  const mid = at.cells.map((c) => [X(c.x), Y(c.y)] as [number, number]);

  return (
    <>
      {rocks.map((r, i) => <Drifting key={i} x={X(r.x)} y={Y(r.y)} r={r.r / U} seed={i * 3 + 2} geo={stones[i % 3]} mat={stone} jolt={jolt} calm={calm} />)}

      <group ref={base}>
        <group position={[X((left + right) / 2), Y(at.board.y + at.board.s + 2), 0]} rotation-x={TILT}>
          <mesh geometry={island} material={ground} scale={[(right - left) / U / 1.72, unit * 0.62, unit * 0.62]} />
        </group>
        <mesh geometry={slab} material={slabMat} position={[X(at.board.x + at.board.s / 2), Y(at.board.y + at.board.s / 2), 0.2]} scale={unit * 1.09} />
        {at.cells.map((c, i) => (
          <mesh key={i} geometry={square} position={[...mid[i], 0.36]} scale={c.s / U}><meshStandardMaterial color="#0F3946" roughness={0.75} envMapIntensity={0.5} /></mesh>
        ))}
        {marks.map((m, i) => m && at.cells[i] && <Stroke key={`${i}${m.letter}${m.by}`} mark={m} ink={ink.current[i]} at={mid[i]} size={at.cells[i].s / U} />)}
        {line && <Strike from={mid[line[0]]} to={mid[line[2]]} calm={calm} />}
      </group>

      <group ref={body} scale={scale} rotation-x={TILT * 0.6}><primitive object={rig.object} /></group>
      <mesh ref={match}><cylinderGeometry args={[0.028 * unit, 0.028 * unit, 1, 10]} /><meshStandardMaterial color="#E9C48C" roughness={0.7} /></mesh>
      <group ref={flame}>
        <mesh scale={[0.36, 0.62, 0.36]} position={[0, 0.3, 0]}><sphereGeometry args={[1, 16, 12]} /><meshBasicMaterial color="#FFD27A" toneMapped={false} /></mesh>
        <Halo position={[0, 0.2, 0.3]} scale={4.4} opacity={0.85} />
      </group>
      <mesh ref={rope}><cylinderGeometry args={[0.04, 0.04, 1, 8]} /><meshBasicMaterial color="#FFB25E" transparent toneMapped={false} /></mesh>
      <group ref={hook}>
        <mesh><torusGeometry args={[0.13, 0.04, 10, 28]} /><meshBasicMaterial color="#FFD08A" toneMapped={false} /></mesh>
        <Halo scale={1.3} opacity={0.7} />
      </group>
      {/* Here rather than beside the set, so it waits until everything above exists. */}
      <Warm active={active} onReady={onReady} />
    </>
  );
};

/** Igno, his lava rock and SOS board, and the stones at the edges. Lies over the section and never takes a click. */
const IntroScene = ({ active, onReady, ...props }: Props & { active: boolean; onReady: () => void }) => {
  const [ready, setReady] = useState(false);
  const start = useCallback(() => { setReady(true); onReady(); }, [onReady]);
  const dpr = useSharpness(1.5, active);
  return (
    <Canvas
      orthographic
      dpr={dpr}
      resize={{ scroll: false }}
      frameloop="never"
      gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping }}
      camera={{ position: [0, 0, 30], zoom: U, near: 0.1, far: 60 }}
      style={{ pointerEvents: "none", opacity: ready ? 1 : 0, transition: "opacity .6s" }}
      aria-hidden="true"
    >
      <Studio />
      <Set active={active} onReady={start} {...props} />
      <Draw on={active && ready} />
    </Canvas>
  );
};

export default IntroScene;

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject, type RefObject } from "react";
import { useFrame, useLoader, useThree, type ThreeEvent } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { useReducedMotion } from "framer-motion";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import * as THREE from "three";
import { gsap } from "gsap";
import pourUrl from "@/assets/stone/pour.webp";
import type { IgnoMove } from "./ignoRig";
import { useIgno } from "./useIgno";
import { Breakout, Cracks, Rubble, Trail } from "./impact";
import { Embers, Glow, StageCanvas, useHandling, usePointer } from "./stage";
import { IdeaBulb, LapRocket } from "./world/props";
import { createLava, type Lava } from "./world/rock";
import { atRest, coldStone, lavaLetter, lavaSpill, pickSplats, setMelt, SPLASH, type Melt } from "./world/lavaLetter";
import LavaSplash from "./world/LavaSplash";
import { grip } from "./world/grip";
import { useEdge, World } from "./world/World";

const RUNWAY_START = -44;
/** The table. */
const DECK = "#1A5F70";

export interface StageHandle {
  move: (m: IgnoMove) => void;
  /** Take off and land again, superhero style. */
  fly: () => void;
  replay: () => void;
  /** Burns the lava brighter as the match is drawn, 0 to 1. */
  kindle: (v: number) => void;
  /** Flares the bulb up. */
  flare: () => void;
  /** Turns the view while the background is dragged, -1 to 1. */
  look: (v: number) => void;
}

interface SceneProps {
  words: string[];
  /** false = everyone already in place (repeat visits, reduced motion) */
  intro: boolean;
  handle: MutableRefObject<StageHandle | null>;
  onImpact: () => void;
  onSettled: () => void;
  onBulb: () => void;
  /** Kept just under the bulb. */
  bulbLabel: RefObject<HTMLElement>;
  /** The words over the foot of the scene. On tall screens Igno is framed in the space above them. */
  copy: RefObject<HTMLElement>;
}

/* ── Lettering ─────────────────────────────────────────────── */

/** The stone face of each letter, by name. `side` is for the edges, and for letters that have no picture. */
const ROCKS = Object.fromEntries(Object.entries(import.meta.glob<string>("@/assets/lava/rock/*.webp", { eager: true, import: "default" })).map(([path, url]) => [path.split("/").pop()!.replace(".webp", ""), url]));

interface Glyph { geo: THREE.BufferGeometry; x: number; w: number; ch: string }

/** One geometry per letter, so each can jump on its own. Cap height is 1. */
function useWord(word: string) {
  const font = useLoader(FontLoader, "/models/tektur.typeface.json");
  return useMemo(() => {
    const glyphs: Glyph[] = [];
    let x = 0;
    const size = 1.45; // makes capitals 1 unit tall in this typeface
    for (const ch of word) {
      if (ch === " ") { x += 0.5; continue; }
      // One hard bevel. The rest of the chamfer is painted on the face.
      const geo = new TextGeometry(ch, { font, size, depth: 0.36, curveSegments: 1, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.034, bevelSegments: 1 });
      const advance = (font.data.glyphs[ch]?.ha ?? 700) * (size / font.data.resolution);
      geo.computeBoundingBox();
      const w = geo.boundingBox!.max.x - geo.boundingBox!.min.x;
      geo.translate(-geo.boundingBox!.min.x - w / 2, 0, -0.18);
      glyphs.push({ geo, x: x + w / 2, w, ch });
      x += Math.max(advance, w) + 0.13;
    }
    return { glyphs, width: x };
  }, [font, word]);
}

/** What the timeline drives for each letter: how far it has risen, and how molten it is. */
interface Lettering { rise: MutableRefObject<{ v: number }[]>; /** The table breaking open round each letter, 0 to 1. */ out: MutableRefObject<{ v: number }[]>; melt: MutableRefObject<Melt[]>; lava: Lava; /** How many letters there are in all. */ count: number }

const Letter = ({ geo, x, w, ch, index, rise, out, melt, lava, count }: Glyph & Lettering & { index: number }) => {
  const ref = useRef<THREE.Group>(null);
  const kick = useRef({ y: 0, turn: 0, glow: 0 });
  const r = (rise.current[index] ??= { v: 0 }), broken = (out.current[index] ??= { v: 0 }), heat = (melt.current[index] ??= coldStone());
  const few = innerWidth < 768, splats = useMemo(() => pickSplats(geo, index + 1, few ? 1 : 2), [geo, index, few]);
  const [face, side, pour] = useLoader(THREE.TextureLoader, [ROCKS[ch] ?? ROCKS.side, ROCKS.side, pourUrl]);
  const look = useMemo(() => {
    side.wrapS = THREE.RepeatWrapping;
    pour.wrapS = pour.wrapT = THREE.MirroredRepeatWrapping;
    pour.colorSpace = THREE.SRGBColorSpace;
    face.anisotropy = side.anisotropy = 4;
    return lavaLetter(lava, index * 1.37 + 0.4, { face, side, pour, own: ch in ROCKS }, w, splats);
  }, [lava, index, face, side, pour, ch, w, splats]);

  useFrame(() => {
    if (!ref.current) return;
    // Below 1 it is still in the table, just deep enough to be out of sight. Above 1 it has been knocked into the air.
    const under = Math.max(0, 1 - r.v);
    ref.current.position.y = (r.v - 1) * (under ? 1.1 : 1.9) + kick.current.y;
    ref.current.rotation.set(under * -0.18, kick.current.turn, Math.sin(r.v * 34) * under * 0.07);
    ref.current.visible = r.v > 0.001;
    setMelt(look.melt, heat, kick.current.glow + Math.max(0, lava.uHeat.value - 0.62) * 0.22);
  });

  const jump = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (r.v < 0.99) return;
    gsap.killTweensOf(kick.current);
    gsap.timeline()
      .to(kick.current, { glow: 1, duration: 0.12 }, 0)
      .to(kick.current, { y: 0.85, duration: 0.24, ease: "power2.out" }, 0)
      .to(kick.current, { turn: "+=" + Math.PI * 2, duration: 0.6, ease: "power2.inOut" }, 0)
      .to(kick.current, { y: 0, glow: 0, duration: 0.55, ease: "bounce.out" });
  };

  return (
    <group position={[x, 0, 0]}>
      <group ref={ref}>
        <mesh geometry={geo} material={look.mat} castShadow receiveShadow onPointerDown={jump} onPointerOver={() => { document.body.dataset.cursor = "grab"; gsap.to(kick.current, { glow: 0.35, duration: 0.2 }); }} onPointerOut={() => { delete document.body.dataset.cursor; gsap.to(kick.current, { glow: 0, duration: 0.6 }); }} />
      </group>
      <Breakout x={0} width={w} seed={index * 97 + 31} out={broken} rise={r} color={DECK} />
      <LavaSplash width={w} seed={index * 61 + 17} side={Math.sign(index - (count - 1) / 2)} melt={heat} splats={splats} pour={pour} few={few} />
    </group>
  );
};

/** The lava at the foot of a word is as hot as its letters are on average. */
const Spill = ({ width, first, count, melt, lava }: { width: number; first: number; count: number; melt: Lettering["melt"]; lava: Lava }) => {
  const depth = 1.1;
  const look = useMemo(() => lavaSpill(lava, width, depth), [lava, width]);
  const mean = useMemo(coldStone, []);
  useFrame(() => {
    const mine = melt.current.slice(first, first + count);
    if (!mine.length) return;
    (Object.keys(mean) as (keyof Melt)[]).forEach((k) => (mean[k] = mine.reduce((n, m) => n + m[k], 0) / mine.length));
    setMelt(look.melt, mean);
  });
  return <mesh material={look.mat} position={[0, 0.03, 0.12 + depth / 2]} rotation-x={-Math.PI / 2}><planeGeometry args={[width, depth]} /></mesh>;
};

const Word = ({ text, match = text, first, maxWidth, maxHeight, anchor, position, ...lettering }: Lettering & {
  text: string;
  /** Another word that has to end up the same letter height. */
  match?: string; first: number;
  maxWidth: number; maxHeight: number; anchor: "left" | "right" | "center"; position: [number, number, number];
}) => {
  const { glyphs, width } = useWord(text);
  const scale = Math.min(maxWidth / Math.max(width, useWord(match).width), maxHeight);
  const shift = anchor === "left" ? 0 : anchor === "right" ? -width : -width / 2;
  return (
    <group position={position} scale={scale}>
      {glyphs.map((g, i) => <Letter key={i} geo={g.geo} x={g.x + shift} w={g.w} ch={g.ch} index={first + i} {...lettering} />)}
      {width > 0 && <group position-x={shift + width / 2}><Spill width={width + 0.3} first={first} count={glyphs.length} melt={lettering.melt} lava={lettering.lava} /></group>}
    </group>
  );
};

/* ── Set ───────────────────────────────────────────────────── */

/** Lights set into the runway. They come on as Igno passes. */
const RunwayLights = ({ runner }: { runner: { z: number } }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const N = 22;
  const colors = useMemo(() => ({ off: new THREE.Color("#1B5463"), on: new THREE.Color("#FFB347"), c: new THREE.Color() }), []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    for (let i = 0; i < N * 2; i++) {
      m.setPosition(i % 2 ? 2.25 : -2.25, 0.012, -5 - Math.floor(i / 2) * 1.8);
      ref.current!.setMatrixAt(i, m);
      ref.current!.setColorAt(i, colors.off);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [colors]);
  useFrame(({ clock }) => {
    for (let i = 0; i < N * 2; i++) {
      const z = -5 - Math.floor(i / 2) * 1.8;
      const passed = THREE.MathUtils.clamp((runner.z - z + 1) / 2, 0, 1);
      const idle = 0.55 + 0.45 * Math.sin(clock.elapsedTime * 1.6 + i * 0.22);
      ref.current!.setColorAt(i, colors.c.copy(colors.off).lerp(colors.on, passed * idle));
    }
    ref.current!.instanceColor!.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, N * 2]}>
      <boxGeometry args={[0.1, 0.02, 1]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
};

/* ── The show ──────────────────────────────────────────────── */

// How far the cracks may run before they would hang off the table.
const LIMITS = { x: 8.8, zMin: -3.35, zMax: 3.4 }, PORTRAIT_LIMITS = { x: 4.2, zMin: -3.5, zMax: 5.3 };
const FAR = 25.5, CLOSE = 15, WARM_UP = 12;
/** How wide the letters may be on a phone: nearly the whole screen, with the camera at z. */
const phoneLetters = (aspect: number, z: number) => THREE.MathUtils.clamp(1.86 * Math.tan(THREE.MathUtils.degToRad(15)) * aspect * (z - 3.95), 6.3, 7.6);

/**
 * Igno's entrance: he sprints at the screen, ignites and takes off over the
 * camera, then drops out of the sky into a fist-first landing that splits the
 * table, sets the land around it alight and throws the lettering up. `fly` repeats the last part on demand.
 */
const Show = ({ words, intro, handle, onImpact, onSettled, onBulb, bulbLabel, copy }: SceneProps) => {
  const rig = useIgno();
  const { camera, size, scene } = useThree();
  const portrait = size.width / size.height < 0.95;
  const calm = !!useReducedMotion();
  const lava = useMemo(createLava, []);
  const actor = useRef<THREE.Group>(null);
  const deck = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const flash = useRef<THREE.PointLight>(null);
  const runner = useMemo(() => ({ x: 0, y: 0, z: RUNWAY_START }), []);
  /** Everything the timeline drives besides Igno himself. */
  const fx = useMemo(() => ({
    fire: { v: 0 }, open: { v: 0 }, heat: { v: 0 }, burst: { v: 0 }, wave: { v: 1 },
    shake: { v: 0 }, dip: { v: 0 }, flash: { v: 0 },
    /** close: 0 = whole stage, 1 = tight on Igno. up: where the camera looks above him. */
    cam: { close: 0, up: 0 },
    /** Fire in the land: how far it has spread, and how much the match adds. */
    front: { v: 0 }, kindle: { v: 0 },
    jolt: { v: 0 }, bulb: { v: 0.8 }, look: { v: 0 },
  }), []);
  const anchor = useMemo(() => new THREE.Vector3(0, 99, 0), []);
  const rise = useRef<{ v: number }[]>([]);
  const out = useRef<{ v: number }[]>([]);
  const melt = useRef<Melt[]>([]);
  /** One letter is hit: its breaks flare, lava splashes up at its foot and on to it, and it all cools again. */
  const strike = useCallback((i: number, wait = 0) => {
    const m = (melt.current[i] ??= coldStone());
    gsap.killTweensOf(m);
    gsap.timeline({ delay: wait })
      .set(m, { flow: 0, cool: 0, splash: 0 })
      .to(m, { splash: 1, duration: SPLASH, ease: "none" }, 0)
      .to(m, { burn: 1, flare: 1, duration: 0.14, ease: "power2.out" }, 0)
      .to(m, { flow: 1, duration: 1.4, ease: "power1.out" }, 0)
      .to(m, { flare: 0, duration: 1.3, ease: "power2.out" }, 0.25)
      .to(m, { cool: 1, duration: 1.7, ease: "power1.inOut" }, 0.8);
  }, []);
  const show = useRef<gsap.core.Timeline>();
  const settled = useRef(!intro);
  /** Frames drawn so far. The show waits for the first few, which are slow. */
  const drawn = useRef(0);
  const base = useMemo(() => ({ pos: new THREE.Vector3(), look: new THREE.Vector3(), near: new THREE.Vector3(), nearLook: new THREE.Vector3(0, 1.9, 0), at: new THREE.Vector3(),
    /** As close as the camera can be with all the letters in view. */
    hold: 0.7 }), []);
  const letters = words.join("").length;
  /** How far back the camera stands. Everything placed by the screen's edge goes by this. */
  const [distance, setDistance] = useState(FAR);

  // Framing: the group sits mid-frame with clear air all round it.
  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / size.height;
    cam.fov = 30;
    const fit = (width: number) => width / (2 * Math.tan(THREE.MathUtils.degToRad(15)) * aspect);
    if (portrait) {
      // Fit head to table edge (about 9 units) between the header and the words.
      // The words may start a little way up the front of the table.
      const top = 76, room = Math.max(180, size.height - top - (copy.current?.offsetHeight ?? 364) + 34);
      const view = Math.max((9 * size.height) / room, 8.2 / aspect);
      base.pos.set(0, 6.4, view / (2 * Math.tan(THREE.MathUtils.degToRad(15))));
      base.look.set(0, 2.1 - (0.5 - (top + room / 2) / size.height) * view, 0);
    } else {
      base.pos.set(0, 4.9, Math.max(FAR, fit(22.5)));
      base.look.set(0, 0.95, 0);
    }
    setDistance(base.pos.z);
    base.near.set(0, 1.7, Math.max(CLOSE, fit(5.6)));
    const [half, front] = portrait ? [phoneLetters(aspect, base.pos.z) / 2 + 0.3, 3.95] : [9, 0.6];
    base.hold = THREE.MathUtils.clamp((base.pos.z - front - half / (Math.tan(THREE.MathUtils.degToRad(15)) * aspect)) / (base.pos.z - base.near.z), 0, 1);
    // Aimed so the landing hits in the clear space above the words.
    const seen = 2 * base.near.z * Math.tan(THREE.MathUtils.degToRad(15));
    const words = (copy.current?.offsetHeight ?? 260) / size.height;
    base.nearLook.set(0, 2.3 - (words / 2 - 0.04) * seen, 0);
    cam.updateProjectionMatrix();
    // Haze starts behind the table however far back the camera has to stand.
    const fog = scene.fog as THREE.Fog | null;
    if (fog) [fog.near, fog.far] = [base.pos.z - 1.5, base.pos.z + 56];
  }, [camera, size, portrait, base, scene, copy]);

  useEffect(() => {
    const letterRise = () => Array.from({ length: letters }, (_, i) => (rise.current[i] ??= { v: 0 }));
    const breaks = () => Array.from({ length: letters }, (_, i) => (out.current[i] ??= { v: 0 }));
    const melts = () => Array.from({ length: letters }, (_, i) => (melt.current[i] ??= coldStone()));
    /** The shock runs outwards from Igno, so the letters beside him go first. */
    const strikeAll = (wait: number) => melts().forEach((_, i) => strike(i, wait + Math.abs(i - (letters - 1) / 2) * 0.09));
    const chill = () => melts().forEach((m) => { gsap.killTweensOf(m); Object.assign(m, coldStone()); });
    const p = rig.pose;
    const settle = () => {
      settled.current = true;
      onSettled();
    };
    const rest = () => Object.assign(p, { run: 0, y: 0, turn: 0, flip: 0, roll: 0, squash: 1, flat: 0, armsUp: 0, wave: 0, shock: 0, fly: 0, hero: 0, lift: 0, heat: 0 });

    /** Down from the sky, fist first, then up on his feet. */
    const slam = (t: gsap.core.Timeline, first: boolean) => {
      t.call(() => {
        Object.assign(runner, { x: -10, y: 11, z: -8 });
        Object.assign(p, { run: 0, fly: 0, hero: 1, lift: 0, turn: -0.35, heat: 1, squash: 1.1 });
      })
        .set(fx.fire, { v: 1.25 })
        .to(fx.cam, { close: first ? 1 : 0.3, up: 0.7, duration: 0.24, ease: "power2.inOut" })
        .to(runner, { x: 0, y: 0, z: 0, duration: 0.56, ease: "power1.in" })
        .to(fx.cam, { up: 0, duration: 0.42, ease: "power1.in" }, "<0.14")
        // Impact. Everything down to "He holds it" starts on this one beat, so each needs its "<".
        .call(() => {
          onImpact();
          fx.jolt.v++;
          if (first) return;
          strikeAll(0.06);
          letterRise().forEach((l, i) => gsap.timeline({ delay: 0.06 + Math.abs(i - (letters - 1) / 2) * 0.09 }).to(l, { v: 1.16, duration: 0.13, ease: "power2.out" }).to(l, { v: 1, duration: 0.6, ease: "bounce.out" }));
        })
        .set(fx.fire, { v: 0 })
        .to(p, { squash: 0.8, duration: 0.05 })
        .fromTo(fx.shake, { v: 1.5 }, { v: 0, duration: 0.75, ease: "power2.out" }, "<")
        .fromTo(fx.dip, { v: 1 }, { v: 0, duration: 1.1, ease: "elastic.out(1, 0.35)" }, "<")
        .fromTo(fx.flash, { v: 1 }, { v: 0, duration: 0.7, ease: "power2.out" }, "<")
        .fromTo(fx.burst, { v: 0.001 }, { v: 1, duration: 1.8, ease: "power1.out" }, "<")
        .fromTo(fx.wave, { v: 0 }, { v: 1, duration: 1.1, ease: "power2.out" }, "<")
        .fromTo(fx.open, { v: 0 }, { v: 1, duration: 0.45, ease: "expo.out" }, "<")
        .fromTo(fx.front, { v: 0 }, { v: 60, duration: 1.8, ease: "power2.out" }, "<")
        .fromTo(fx.heat, { v: 1 }, { v: 0.62, duration: 2.6, ease: "power1.inOut" }, "<")
        .to(p, { squash: 0.94, duration: 0.45, ease: "back.out(2.5)" }, "<0.05")
        .to(p, { heat: 0, duration: 1.2 }, "<")
        // He holds it, then looks up.
        .addLabel("look", "<0.5")
        .to(p, { lift: 1, duration: 0.5, ease: "power2.inOut" }, "look")
        .addLabel("up", "look+=0.75");
      if (first) {
        // As he looks up the letters smash through the table, throwing up lava, from the middle outwards. The camera waits for the last one.
        // After that first time they are standing there when he hits it.
        const stagger = { each: 0.1, from: "center" } as const, at = "look+=0.25";
        t.to(fx.cam, { close: () => base.hold, duration: 0.6, ease: "power2.inOut" }, "look")
          .fromTo(fx.shake, { v: 0.15 }, { v: 0.75, duration: 0.3, ease: "power1.in" }, "look")
          .call(() => strikeAll(0), undefined, at)
          .to(letterRise(), { v: 1, duration: 0.6, ease: "back.out(1.9)", stagger }, at)
          .fromTo(breaks(), { v: 0.001 }, { v: 1, duration: 1.25, ease: "none", stagger }, at)
          .to(fx.shake, { v: 0, duration: 0.8, ease: "power2.out" }, "look+=0.55")
          .fromTo(fx.flash, { v: 0.7 }, { v: 0, duration: 1, ease: "power2.out" }, at)
          .addLabel("up", "look+=1.5");
      }
      t.to(fx.cam, { close: 0, duration: 1.15, ease: "power3.inOut" }, first ? "up" : "up-=0.1")
        .to(p, { hero: 0, lift: 0, turn: 0, duration: 0.55, ease: "power2.inOut" }, "up+=0.1")
        .to(p, { squash: 1.06, duration: 0.3, ease: "power2.out" }, "<")
        .to(p, { squash: 1, duration: 0.5, ease: "elastic.out(1, 0.5)" }, ">");
      return t;
    };

    /** Crouch, ignite, gone. */
    const launch = (t: gsap.core.Timeline, to: { x: number; y: number; z: number }, at?: string) =>
      t.to(p, { run: 0, squash: 0.72, duration: 0.14, ease: "power2.out" }, at)
        .to(p, { heat: 1, duration: 0.14 }, "<")
        .set(fx.fire, { v: 1 })
        .to(p, { fly: 1, squash: 1.12, duration: 0.2, ease: "power2.out" })
        .to(runner, { ...to, duration: 0.62, ease: "power2.in" }, "<")
        .fromTo(fx.shake, { v: 0 }, { v: 0.7, duration: 0.5, ease: "power2.in" }, "<")
        .to(fx.shake, { v: 0, duration: 0.3 })
        .set(fx.fire, { v: 0 }, "<");

    const clear = () => {
      show.current?.kill();
      rig.stop();
      settled.current = false;
      rest();
      Object.assign(fx.cam, { close: 0, up: 0 });
      fx.fire.v = fx.burst.v = fx.shake.v = fx.dip.v = fx.flash.v = 0;
      fx.wave.v = 1;
    };

    const play = () => {
      clear();
      p.run = 1;
      Object.assign(runner, { x: 0, y: 0, z: RUNWAY_START });
      fx.open.v = fx.heat.v = fx.front.v = 0;
      fx.cam.close = 0.45;
      letterRise().forEach((l) => { gsap.killTweensOf(l); l.v = 0; });
      breaks().forEach((b) => (b.v = 0));
      chill();
      const t = (show.current = gsap.timeline({ paused: drawn.current < WARM_UP, defaults: { immediateRender: false }, onComplete: settle }));
      t.to(runner, { z: 1.8, duration: 2.1, ease: "power1.in" }).to(fx.cam, { close: 0.25, duration: 2.1, ease: "none" }, 0);
      launch(t, { x: 0, y: base.pos.y + 0.6, z: base.pos.z + 3 });
      slam(t, true).to(p, { wave: 1, duration: 0.25, ease: "back.out(2)" }, "-=0.1").to(p, { wave: 0, duration: 0.3 }, "+=1.1");
    };

    const fly = () => {
      if (!settled.current) return;
      clear();
      const t = (show.current = gsap.timeline({ defaults: { immediateRender: false }, onComplete: settle }));
      // The table knits itself whole and the land goes cold while he gathers himself, ready to be broken again.
      t.to(fx.open, { v: 0, duration: 0.6, ease: "power2.inOut" })
        .to(fx.front, { v: 0, duration: 0.6, ease: "power2.in" }, "<")
        .to(fx.heat, { v: 0, duration: 0.6 }, "<")
        .call(() => melts().forEach((m) => { gsap.killTweensOf(m); m.splash = 1; gsap.to(m, { burn: 0, flare: 0, flow: 0, cool: 1, duration: 0.6, ease: "power2.inOut" }); }), undefined, "<")
        .to(p, { squash: 0.86, duration: 0.6, ease: "power2.inOut" }, "<");
      launch(t, { x: 1.5, y: 18, z: 3 });
      slam(t, false);
    };

    if (intro) play();
    else {
      Object.assign(runner, { x: 0, y: 0, z: 0 });
      fx.open.v = 1;
      fx.front.v = 60;
      fx.heat.v = 0.62;
      letterRise().forEach((l) => (l.v = 1));
      melts().forEach((m) => Object.assign(m, atRest));
      onSettled();
    }

    handle.current = { replay: play, fly, move: (m) => settled.current && rig.play(m),
      kindle: (v) => gsap.to(fx.kindle, { v, duration: 0.3, overwrite: true }),
      flare: () => gsap.timeline({ overwrite: true }).to(fx.bulb, { v: 0.1, duration: 0.07 }).to(fx.bulb, { v: 1.5, duration: 0.14 }).to(fx.bulb, { v: 0.95, duration: 0.9 }),
      look: (v) => gsap.to(fx.look, { v, duration: v ? 0.25 : 1.1, ease: v ? "power2.out" : "power3.out", overwrite: true }),
    };
    const mine = melt.current;
    return () => { show.current?.kill(); mine.forEach((m) => gsap.killTweensOf(m)); };
    // Resizing must not restart the show.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rig, intro, letters]);

  // Measured when it changes. Asking for it in every frame would make the browser lay the page out each time.
  const labelHalf = useRef(0);
  useEffect(() => {
    const el = bulbLabel.current;
    if (!el) return;
    const ro = new ResizeObserver(() => { labelHalf.current = el.offsetWidth / 2 + 12; });
    ro.observe(el);
    return () => ro.disconnect();
  }, [bulbLabel]);

  const press = useHandling(rig, settled);
  const edge = useEdge();
  const at = useMemo(() => new THREE.Vector3(), []);
  const drift = useRef(new THREE.Vector2());
  const pointer = usePointer();

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (drawn.current < WARM_UP && ++drawn.current === WARM_UP) show.current?.play();
    const { cam, shake, wave, dip } = fx;
    // He faces front through the show and follows the pointer once it is over.
    if (settled.current) rig.look.set(pointer.current.x, pointer.current.y - 0.1);
    else rig.look.set(0, 0);
    rig.update(dt);
    actor.current?.position.set(runner.x, runner.y, runner.z);
    if (deck.current) {
      deck.current.position.y = -dip.v * 0.42;
      deck.current.rotation.x = dip.v * 0.022;
    }
    drift.current.lerp(pointer.current, 1 - Math.exp(-dt * 3));
    const s = shake.v * 0.3, t = state.clock.elapsedTime * 62;
    camera.position.lerpVectors(base.pos, base.near, cam.close);
    camera.position.x += drift.current.x * 0.9 + fx.look.v * 7 + Math.sin(t) * s;
    camera.position.y += drift.current.y * 0.35 + Math.cos(t * 1.3) * s;
    base.at.lerpVectors(base.look, base.nearLook, cam.close);
    base.at.y += cam.up * 3.4;
    camera.lookAt(base.at);
    lava.uFront.value = fx.front.v;
    lava.uHeat.value = 0.62 + fx.kindle.v * 1.5 + fx.flash.v * 0.8;
    if (flash.current) flash.current.intensity = fx.flash.v * 220 + (fx.heat.v + fx.kindle.v) * 5;
    if (bulbLabel.current && labelHalf.current) {
      at.copy(anchor).project(camera);
      const half = labelHalf.current;
      const x = THREE.MathUtils.clamp((at.x * 0.5 + 0.5) * size.width, half, size.width - half);
      bulbLabel.current.style.transform = `translate(${x.toFixed(1)}px, ${((0.5 - at.y * 0.5) * size.height).toFixed(1)}px) translateX(-50%)`;
      bulbLabel.current.style.visibility = "visible";
    }
    if (ring.current) {
      ring.current.scale.setScalar(0.6 + wave.v * 11);
      (ring.current.material as THREE.MeshBasicMaterial).opacity = (1 - wave.v) * 0.9;
      ring.current.visible = wave.v < 1;
    }
  });

  const split = Math.ceil(words.length / 2);
  const left = words.slice(0, split).join(" "), right = words.slice(split).join(" ");
  const all = words.join(" ");
  const lettering = { rise, out, melt, lava, count: letters };

  return (
    <>
      <group ref={actor}>
        <group {...press} onPointerDown={(e) => { grip.held = true; window.addEventListener("pointerup", () => { grip.held = false; }, { once: true }); press.onPointerDown(e); }}><primitive object={rig.object} /></group>
      </group>
      <Trail actor={actor} fire={fx.fire} />

      <group ref={deck}>
        <RoundedBox args={[portrait ? 9 : 18.4, 0.8, portrait ? 9.5 : 7.4]} radius={0.32} smoothness={5} position={[0, -0.4, portrait ? 0.9 : 0]} receiveShadow castShadow>
          <meshStandardMaterial color={DECK} roughness={0.62} envMapIntensity={0.7} />
        </RoundedBox>
        <Cracks open={fx.open} heat={fx.heat} limits={portrait ? PORTRAIT_LIMITS : LIMITS} />
        <Rubble open={fx.open} burst={fx.burst} color={DECK} />
        <pointLight ref={flash} position={[0, 0.5, 2.3]} color="#FF9A4D" distance={16} decay={1.7} intensity={0} />
        <mesh ref={ring} position={[0, 0.04, 0]} rotation-x={-Math.PI / 2} visible={false}>
          <ringGeometry args={[0.93, 1, 80]} />
          <meshBasicMaterial color="#FFB347" transparent toneMapped={false} depthWrite={false} />
        </mesh>
      {portrait ? (
        <Word text={all} first={0} {...lettering} maxWidth={phoneLetters(size.width / size.height, distance)} maxHeight={1.5} anchor="center" position={[0, 0, 3.7]} />
      ) : (
        <>
          <Word text={right ? left : ""} match={right || undefined} first={0} {...lettering} maxWidth={5.8} maxHeight={1.75} anchor="right" position={[-2.75, 0, 0.3]} />
          <Word text={right} match={left} first={left.replace(/ /g, "").length} {...lettering} maxWidth={5.8} maxHeight={1.75} anchor="left" position={[2.75, 0, 0.3]} />
          {!right && <Word text={left} first={0} {...lettering} maxWidth={7} maxHeight={1.2} anchor="center" position={[0, 0, 2.9]} />}
        </>
      )}
      </group>

      <mesh position={[0, -0.22, RUNWAY_START / 2 - 3]} receiveShadow>
        <boxGeometry args={[5, 0.42, -RUNWAY_START]} />
        <meshStandardMaterial color="#0F4452" roughness={0.7} envMapIntensity={0.5} />
      </mesh>
      <RunwayLights runner={runner} />
      <World lava={lava} jolt={fx.jolt} distance={distance} portrait={portrait} calm={calm} />
      <IdeaBulb
        at={portrait ? [-(edge(-1, distance) - 1.15), 4.75, -1] : [-(edge(-2, distance) - 3.1), 5.1, -2]}
        scale={portrait ? 0.62 : 1.12} power={fx.bulb} anchor={anchor} onTap={onBulb} calm={calm}
      />
      <LapRocket reach={portrait ? 7.5 : edge(-13, distance) * 0.8} scale={portrait ? 0.6 : 0.95} height={portrait ? 7.4 : 5.9} calm={calm} />
      <Embers burst={fx.burst} />
      <Glow />
    </>
  );
};

const LandingScene = ({ active, ...props }: SceneProps & { active: boolean }) => (
  <StageCanvas active={active}>
    <fog attach="fog" args={["#0B3A47", 24, 82]} />
    <Show {...props} />
  </StageCanvas>
);

export default LandingScene;

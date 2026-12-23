import { useEffect, useLayoutEffect, useMemo, useRef, type MutableRefObject, type RefObject } from "react";
import { useFrame, useLoader, useThree, type ThreeEvent } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { useReducedMotion } from "framer-motion";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import * as THREE from "three";
import { gsap } from "gsap";
import type { IgnoMove } from "./ignoRig";
import { useIgno } from "./useIgno";
import { Cracks, Rubble, Trail } from "./impact";
import { Embers, Glow, StageCanvas, useHandling, usePointer } from "./stage";
import { IdeaBulb, LapRocket } from "./world/props";
import { createLava } from "./world/rock";
import { grip } from "./world/grip";
import { useEdge, World } from "./world/World";

const FLAME = new THREE.Color("#FF7A2F"), COOL = new THREE.Color("#C9D8D8");
const RUNWAY_START = -44;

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

interface Glyph { geo: THREE.BufferGeometry; x: number }

/** One geometry per letter, so each can jump on its own. Cap height is 1. */
function useWord(word: string) {
  const font = useLoader(FontLoader, "/models/archivo-expanded.typeface.json");
  return useMemo(() => {
    const glyphs: Glyph[] = [];
    let x = 0;
    const size = 1.45; // makes capitals 1 unit tall in this typeface
    for (const ch of word) {
      if (ch === " ") { x += 0.5; continue; }
      const geo = new TextGeometry(ch, { font, size, depth: 0.42, curveSegments: 10, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.022, bevelSegments: 4 });
      const advance = (font.data.glyphs[ch]?.ha ?? 700) * (size / font.data.resolution);
      geo.computeBoundingBox();
      const w = geo.boundingBox!.max.x - geo.boundingBox!.min.x;
      geo.translate(-geo.boundingBox!.min.x - w / 2, 0, -0.21);
      glyphs.push({ geo, x: x + w / 2 });
      x += Math.max(advance, w) + 0.09;
    }
    return { glyphs, width: x };
  }, [font, word]);
}

const Letter = ({ geo, x, index, rise }: Glyph & { index: number; rise: MutableRefObject<{ v: number }[]> }) => {
  const ref = useRef<THREE.Group>(null);
  const mat = useRef<THREE.MeshPhysicalMaterial>(null);
  const kick = useRef({ y: 0, turn: 0, glow: 0 });
  const r = (rise.current[index] ??= { v: 0 });

  useFrame(() => {
    if (!ref.current) return;
    ref.current.position.y = (r.v - 1) * 1.9 + kick.current.y;
    ref.current.rotation.set((1 - r.v) * -0.7, kick.current.turn, 0);
    ref.current.visible = r.v > 0.001;
    if (mat.current) {
      // A little cool light of their own keeps the letters white; flame colour when touched.
      mat.current.emissive.lerpColors(COOL, FLAME, Math.min(1, kick.current.glow * 2.5));
      mat.current.emissiveIntensity = 0.26 + kick.current.glow * 0.8;
    }
  });

  const jump = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (r.v < 0.99) return;
    gsap.killTweensOf(kick.current);
    gsap.timeline()
      .to(kick.current, { y: 0.85, glow: 0.75, duration: 0.24, ease: "power2.out" })
      .to(kick.current, { turn: "+=" + Math.PI * 2, duration: 0.6, ease: "power2.inOut" }, 0)
      .to(kick.current, { y: 0, duration: 0.55, ease: "bounce.out" })
      .to(kick.current, { glow: 0, duration: 0.6 }, "<");
  };

  return (
    <group position={[x, 0, 0]}>
      <group ref={ref}>
        <mesh geometry={geo} castShadow receiveShadow onPointerDown={jump} onPointerOver={() => { document.body.dataset.cursor = "grab"; gsap.to(kick.current, { glow: 0.3, duration: 0.2 }); }} onPointerOut={() => { delete document.body.dataset.cursor; gsap.to(kick.current, { glow: 0, duration: 0.4 }); }}>
          <meshPhysicalMaterial ref={mat} color="#FFFFFF" envMapIntensity={1.5} roughness={0.32} clearcoat={0.6} clearcoatRoughness={0.25} />
        </mesh>
      </group>
    </group>
  );
};

const Word = ({ text, match = text, first, rise, maxWidth, maxHeight, anchor, position }: {
  text: string;
  /** Another word that has to end up the same letter height. */
  match?: string; first: number; rise: MutableRefObject<{ v: number }[]>;
  maxWidth: number; maxHeight: number; anchor: "left" | "right" | "center"; position: [number, number, number];
}) => {
  const { glyphs, width } = useWord(text);
  const scale = Math.min(maxWidth / Math.max(width, useWord(match).width), maxHeight);
  const shift = anchor === "left" ? 0 : anchor === "right" ? -width : -width / 2;
  return (
    <group position={position} scale={scale}>
      {glyphs.map((g, i) => <Letter key={i} geo={g.geo} x={g.x + shift} index={first + i} rise={rise} />)}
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

const DECK = "#1A5F70";
// How far the cracks may run before they would hang off the table.
const LIMITS = { x: 8.8, zMin: -3.35, zMax: 3.4 }, PORTRAIT_LIMITS = { x: 4.2, zMin: -3.5, zMax: 5.3 };
const FAR = 25.5, CLOSE = 15, WARM_UP = 12;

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
  const show = useRef<gsap.core.Timeline>();
  const settled = useRef(!intro);
  /** Frames drawn so far. The show waits for the first few, which are slow. */
  const drawn = useRef(0);
  const base = useMemo(() => ({ pos: new THREE.Vector3(), look: new THREE.Vector3(), near: new THREE.Vector3(), nearLook: new THREE.Vector3(0, 1.9, 0), at: new THREE.Vector3() }), []);
  const letters = words.join("").length;

  // Framing: the group sits mid-frame with clear air all round it.
  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / size.height;
    cam.fov = 30;
    const fit = (width: number) => width / (2 * Math.tan(THREE.MathUtils.degToRad(15)) * aspect);
    if (portrait) {
      // Fit head to table edge (about 9 units) between the header and the words.
      const top = 76, room = Math.max(180, size.height - top - (copy.current?.offsetHeight ?? 330));
      const view = Math.max((9 * size.height) / room, 8.2 / aspect);
      base.pos.set(0, 6.4, view / (2 * Math.tan(THREE.MathUtils.degToRad(15))));
      base.look.set(0, 2.1 - (0.5 - (top + room / 2) / size.height) * view, 0);
    } else {
      base.pos.set(0, 4.9, Math.max(FAR, fit(22.5)));
      base.look.set(0, 0.95, 0);
    }
    base.near.set(0, 1.7, Math.max(CLOSE, fit(5.6)));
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
        .to(fx.cam, { close: first ? 1 : 0.7, up: 0.7, duration: 0.24, ease: "power2.inOut" })
        .to(runner, { x: 0, y: 0, z: 0, duration: 0.56, ease: "power1.in" })
        .to(fx.cam, { up: 0, duration: 0.42, ease: "power1.in" }, "<0.14")
        // Impact. Everything down to "He holds it" starts on this one beat, so each needs its "<".
        .call(() => { onImpact(); fx.jolt.v++; })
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
        .to(p, { lift: 1, duration: 0.5, ease: "power2.inOut" }, "<0.5")
        .addLabel("up", "+=0.25");
      if (first) t.to(letterRise(), { v: 1, duration: 1, ease: "elastic.out(1, 0.62)", stagger: { each: 0.055, from: "center" } }, "up");
      t.to(fx.cam, { close: 0, duration: 1.15, ease: "power3.inOut" }, first ? "up-=0.35" : "up-=0.1")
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
      letterRise().forEach((l) => (l.v = 0));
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
      onSettled();
    }

    handle.current = { replay: play, fly, move: (m) => settled.current && rig.play(m),
      kindle: (v) => gsap.to(fx.kindle, { v, duration: 0.3, overwrite: true }),
      flare: () => gsap.timeline({ overwrite: true }).to(fx.bulb, { v: 0.1, duration: 0.07 }).to(fx.bulb, { v: 1.5, duration: 0.14 }).to(fx.bulb, { v: 0.95, duration: 0.9 }),
      look: (v) => gsap.to(fx.look, { v, duration: v ? 0.25 : 1.1, ease: v ? "power2.out" : "power3.out", overwrite: true }),
    };
    return () => { show.current?.kill(); };
    // Resizing must not restart the show.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rig, intro, letters]);

  const press = useHandling(rig, settled);
  const edge = useEdge();
  const distance = base.pos.z || FAR;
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
    if (bulbLabel.current) {
      at.copy(anchor).project(camera);
      const half = bulbLabel.current.offsetWidth / 2 + 12;
      const x = THREE.MathUtils.clamp((at.x * 0.5 + 0.5) * size.width, half, size.width - half);
      bulbLabel.current.style.transform = `translate(${x.toFixed(1)}px, ${((0.5 - at.y * 0.5) * size.height).toFixed(1)}px) translateX(-50%)`;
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
        <Word text={all} first={0} rise={rise} maxWidth={6.3} maxHeight={1.3} anchor="center" position={[0, 0, 3.7]} />
      ) : (
        <>
          <Word text={right ? left : ""} match={right || undefined} first={0} rise={rise} maxWidth={5.3} maxHeight={1.75} anchor="right" position={[-2.75, 0, 0.3]} />
          <Word text={right} match={left} first={left.replace(/ /g, "").length} rise={rise} maxWidth={5.3} maxHeight={1.75} anchor="left" position={[2.75, 0, 0.3]} />
          {!right && <Word text={left} first={0} rise={rise} maxWidth={7} maxHeight={1.2} anchor="center" position={[0, 0, 2.9]} />}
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

import { useCallback, useEffect, useMemo, useState } from "react";
import { useThree } from "@react-three/fiber";
import { gsap } from "gsap";
import { hold } from "@/lib/hold";

/**
 * Draws every 3D scene on the site. All of them are drawn in the same step, straight after Lenis
 * has scrolled the page (see lib/lenis), so a scene never shows the scroll position of the frame before.
 *
 * It also watches how long frames take. A computer that keeps up is left alone. On one that
 * doesn't, scenes that are on show together take turns, and then they are drawn with somewhat fewer pixels,
 * but never fewer than an ordinary screen has.
 */
interface Scene { /** False once its page has gone. React takes a canvas apart half a second after that. */ live: () => boolean; draw: (dt: number) => void; owed: number; /** Costs next to nothing, so it never has to wait its turn. */ small: boolean }

const scenes = new Set<Scene>(), listeners = new Set<() => void>();
/** Share of the full resolution at each step down. */
const SHARP = [1, 0.8];
const KEY = "iedc-pace", FRAMES = 60;
/** Slower than about 45 frames a second counts as struggling. */
const SLOW = 1 / 45;

let level = Math.min(SHARP.length - 1, Number(sessionStorage.getItem(KEY)) || 0);
const watch = { n: 0, time: 0, before: 0, tried: false, done: false, rest: 1.5 };
let turn = 0, all = 0, sharing = false;

function step(to: number) {
  level = to;
  sessionStorage.setItem(KEY, String(to));
  // A canvas is wiped when its size changes, so each of them is drawn again at once.
  all = 12;
  watch.rest = 0.6;
  listeners.forEach((tell) => tell());
}

function measure(dt: number) {
  // A long gap is a hidden tab or a page loading, and says nothing about drawing.
  if (watch.done || dt > 0.2) return;
  if ((watch.rest -= dt) > 0) { watch.n = watch.time = 0; return; }
  watch.n++;
  watch.time += dt;
  if (watch.n < FRAMES) return;
  const mean = watch.time / watch.n;
  watch.n = watch.time = 0;
  if (watch.tried) {
    watch.tried = false;
    // Fewer pixels made no difference, so something else sets the pace, like a phone saving its battery. Back to sharp.
    if (mean > watch.before * 0.9) { watch.done = true; step(level - 1); return; }
  }
  if (mean <= SLOW) return;
  if (!sharing && scenes.size > 1) { sharing = true; return; }
  if (level < SHARP.length - 1) {
    Object.assign(watch, { before: mean, tried: true });
    step(level + 1);
  }
}

function tick(_time: number, ms: number) {
  if (hold.on) return;
  const dt = ms / 1000;
  measure(dt);
  const list = [...scenes].filter((s) => s.live()), big = list.filter((s) => !s.small);
  if (all > 0) all--;
  const share = sharing && !all && big.length > 1;
  if (share) turn = (turn + 1) % big.length;
  list.forEach((s) => {
    s.owed += dt;
    if (share && !s.small && s !== big[turn]) return;
    const owed = Math.min(s.owed, 0.1);
    s.owed = 0;
    s.draw(owed);
  });
}

/** Use inside a canvas with frameloop="never". It is drawn from `start` until `stop`. */
export function useDrawing({ shadowed, small = false }: { /** Whether anything on show casts a shadow. */ shadowed?: () => boolean; small?: boolean } = {}) {
  const get = useThree((s) => s.get);
  const run = useMemo(() => {
    let n = 0;
    const scene: Scene = {
      owed: 0,
      small,
      live: () => get().gl.domElement.isConnected,
      draw: (dt) => {
        const { gl, clock, advance } = get();
        // Every other frame is enough for soft shadows, and they are half the work.
        gl.shadowMap.autoUpdate = false;
        if (n++ % 2 === 0 && (!shadowed || shadowed())) gl.shadowMap.needsUpdate = true;
        advance(clock.elapsedTime + dt, false);
      },
    };
    return {
      start: () => {
        if (scenes.has(scene)) return;
        n = 0;
        scene.owed = 1 / 60;
        if (!scenes.size) { gsap.ticker.add(tick); watch.rest = Math.max(watch.rest, 0.5); }
        scenes.add(scene);
      },
      stop: () => { if (scenes.delete(scene) && !scenes.size) gsap.ticker.remove(tick); },
      /** One frame now, whether it is running or not. */
      once: () => { const { gl, clock, advance } = get(); gl.shadowMap.needsUpdate = true; advance(clock.elapsedTime + 1 / 60, false); },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [get]);
  useEffect(() => run.stop, [run]);
  return run;
}

/** Put this last in a canvas with frameloop="never". It is drawn for as long as `on`. */
export const Draw = ({ on }: { on: boolean }) => {
  const run = useDrawing();
  useEffect(() => { if (on) run.start(); else run.stop(); }, [on, run]);
  return null;
};

/** How sharply to draw a canvas: as sharp as the screen, but never over `max`, and less on a computer that struggles. */
export function useSharpness(max: number, active = true) {
  const now = useCallback(() => Math.max(1, Math.min(devicePixelRatio, max) * SHARP[level]), [max]);
  const [value, set] = useState(now);
  useEffect(() => {
    // One that is resting keeps its last picture, so it only changes once it runs again.
    if (!active) return;
    const tell = () => set(now());
    tell();
    listeners.add(tell);
    return () => { listeners.delete(tell); };
  }, [active, now]);
  return value;
}

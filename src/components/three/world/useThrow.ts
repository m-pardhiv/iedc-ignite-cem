import { useMemo } from "react";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { grip } from "./grip";

/**
 * Lets an object be grabbed, thrown and spun. It floats back on a loose spring.
 * A press without movement counts as a tap.
 */
export function useThrow({ onTap, upright = false, loose = 5 }: { onTap?: () => void; upright?: boolean; loose?: number } = {}) {
  const { camera, size } = useThree();
  const state = useMemo(() => ({ x: 0, y: 0, vx: 0, vy: 0, turn: 0, spin: 0, held: false }), []);

  /** Call every frame, then add x and y to the object's own position. */
  const step = (dt: number) => {
    const s = state;
    if (!s.held) {
      s.vx += (-s.x * loose - s.vx * 1.7) * dt;
      s.vy += (-s.y * loose - s.vy * 1.7) * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (upright) s.spin += (Math.round(s.turn / (Math.PI * 2)) * Math.PI * 2 - s.turn) * 5 * dt;
    }
    s.spin *= Math.exp(-dt * (upright ? 1.5 : 0.8));
    s.turn += s.spin * dt;
    return s;
  };

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const s = state;
    const unit = (2 * e.distance * Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2))) / size.height;
    let { clientX: px, clientY: py, timeStamp: pt } = e.nativeEvent;
    const from = { x: px, y: py };
    let moved = false;
    s.held = grip.held = true;
    s.vx = s.vy = 0;
    const move = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - from.x, ev.clientY - from.y) < 6) return;
      moved = true;
      const dx = (ev.clientX - px) * unit, dy = -(ev.clientY - py) * unit, dt = Math.max(0.004, (ev.timeStamp - pt) / 1000);
      s.x += dx;
      s.y += dy;
      s.vx += (dx / dt - s.vx) * 0.4;
      s.vy += (dy / dt - s.vy) * 0.4;
      [px, py, pt] = [ev.clientX, ev.clientY, ev.timeStamp];
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      s.held = grip.held = false;
      // Held still before letting go: dropped, not thrown.
      if (ev.timeStamp - pt > 90) s.vx = s.vy = 0;
      s.vx = THREE.MathUtils.clamp(s.vx, -26, 26);
      s.vy = THREE.MathUtils.clamp(s.vy, -26, 26);
      s.spin -= s.vx * 0.4;
      if (!moved && ev.type === "pointerup") {
        s.spin += 2.4;
        onTap?.();
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  return {
    step,
    state,
    handlers: {
      onPointerDown,
      onPointerOver: (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); document.body.dataset.cursor = "grab"; },
      onPointerOut: () => { delete document.body.dataset.cursor; },
    },
  };
}

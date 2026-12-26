import { createContext, useContext } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import type { Lava } from "@/components/three/world/rock";

/** The camera hangs this far out, and sees this much height at z = 0. */
export const DISTANCE = 20;
export const VIEW = 2 * Math.tan((15 * Math.PI) / 180) * DISTANCE;

export interface Spot { top: number; height: number }
/** The page, as the world needs to know it. All in world units, with the first screen centred on y = 0. */
export interface Space {
  aspect: number;
  /** Phones and narrow windows. */
  narrow: boolean;
  calm: boolean;
  /** Pixels in one unit. */
  ppu: number;
  /** The share of half the screen that content fills. The walls start there. */
  inner: number;
  /** The middle of a part of the page marked data-world. */
  y: (name: string) => number | undefined;
  spot: (name: string) => Spot | undefined;
  bottom: number;
  /** Half the width of the view at depth z. */
  edge: (z: number) => number;
  lava: Lava;
  /** How hard the ground is shaking. */
  shake: { v: number };
  /** Goes up by one at every blow. */
  jolt: { v: number };
}
export const SpaceContext = createContext<Space>(null!);
export const useSpace = () => useContext(SpaceContext);

/** True when the press landed on the world itself, and not on a button or a panel in front of it. */
export const free = (e: ThreeEvent<PointerEvent>) => !(e.nativeEvent.target as Element | null)?.closest?.("a, button, input, label, summary, header, footer, [data-solid], [role=button]");

/** Makes something in the world pressable. */
export const pressable = (act: (e: ThreeEvent<PointerEvent>) => void) => ({
  onPointerOver: (e: ThreeEvent<PointerEvent>) => { if (free(e)) document.body.dataset.cursor = "grab"; },
  onPointerOut: () => { delete document.body.dataset.cursor; },
  onPointerDown: (e: ThreeEvent<PointerEvent>) => {
    if (!free(e)) return;
    e.stopPropagation();
    act(e);
  },
});

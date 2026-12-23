import { useReducedMotion } from "framer-motion";
import { canRender3D } from "./webgl";

/**
 * One rocket travels down the whole home page (see RocketFlight). The scenes tell it
 * where its landing spots are on their canvas, and it works out the rest.
 */
export interface Dock {
  /** The canvas or element the spot belongs to. */
  el: HTMLElement;
  /** Pixels from that element's top left corner. */
  x: number;
  y: number;
  /** Pixels per unit of the rocket model, which is about 2.5 units tall. */
  size: number;
}
export type DockName = "pad" | "i1" | "i2" | "i3" | "i4" | "team";

export const flight = {
  docks: {} as Partial<Record<DockName, Dock>>,
  /** A hop from wherever it is standing, 0 to 1. */
  hop: { v: 0 },
  /** The journey section: where its pin starts, and how far one stop is. Set by Journey. */
  journey: null as { top: number; stop: number } | null,
};

/** Whether this visitor gets the rocket and the pinned journey. */
export const useFlight = () => !useReducedMotion() && canRender3D();

import { useReducedMotion } from "framer-motion";
import { canRender3D } from "./webgl";

/** The sections of the home page the rocket calls at, in order. It only passes over "home", which has no pad. */
export const STOPS = ["home", "intro", "events", "gallery", "team", "contact"] as const;
export type Stop = (typeof STOPS)[number];

export const flight = {
  /** Makes the rocket jump on the spot, if it is standing on a pad. Set by RocketFlight. */
  hop: null as (() => void) | null,
};

/** Whether this visitor gets the rocket and its landing pads. */
export const useFlight = () => !useReducedMotion() && canRender3D();

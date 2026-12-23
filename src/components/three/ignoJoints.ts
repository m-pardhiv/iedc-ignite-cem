import * as THREE from "three";

/**
 * Igno's proportions, shared by the sculpt (scripts/mascot) and the rig.
 * Change them and run `npm run build:mascot` to re-sculpt him.
 * Feet at y = 0, facing +z.
 */
export const TORSO = 0, ARM = [1, 2], FOREARM = [3, 4], THIGH = [5, 6], SHIN = [7, 8];
export const BONE_COUNT = 9;

/** One golden skin for face, back of the head and body, as on the poster. */
export const SKIN = "#F8A23C";

/** Centre line of the body. */
export const CX = 0.03;
/** Where the head sits. */
export const NECK = new THREE.Vector3(CX, 1.57, 0);
/** The round part of the head, from the neck: centre height, then radii. */
export const SKULL = { y: 1.02, size: [1.22, 1.08, 1.08] as const };

/** How far the arms are held out from straight down in the sculpted pose. */
export const ARM_ANGLE = 0.95;
export const ARM_LENGTH = 0.72;
/** Radius at the shoulder, elbow and hand. */
export const ARM_WIDTH = [0.265, 0.275, 0.27];

export const side = (i: number) => (i ? 1 : -1);
const alongArm = (i: number, length: number) =>
  new THREE.Vector3(CX + side(i) * (0.47 + Math.sin(ARM_ANGLE) * length), 1.37 - Math.cos(ARM_ANGLE) * length, 0);

export const JOINTS = {
  shoulder: [0, 1].map((i) => alongArm(i, 0)),
  elbow: [0, 1].map((i) => alongArm(i, 0.36)),
  hand: [0, 1].map((i) => alongArm(i, ARM_LENGTH)),
  hip: [0, 1].map((i) => new THREE.Vector3(CX + side(i) * 0.31, 0.7, 0)),
  knee: [0, 1].map((i) => new THREE.Vector3(CX + side(i) * 0.32, 0.43, 0.01)),
};

import { ARM, ARM_LENGTH, ARM_WIDTH, CX, FOREARM, JOINTS, SHIN, side, THIGH, TORSO } from "../../src/components/three/ignoJoints";
import { blend, ellipsoid, hypot, limb, sculpt, smooth } from "./sculpt";

/**
 * Igno's body: a soft pear-shaped torso with separate arms and legs that melt
 * into it. Sculpted with the arms held out, so the skin between arm and torso
 * is never shared and nothing stretches when he moves.
 */
const { max, min, abs } = Math;

const torso = (x: number, y: number, z: number) => {
  const belly = ellipsoid(x - CX, y - 1.01, z - 0.03, 0.64, 0.55, 0.56);
  const chest = ellipsoid(x - CX, y - 1.46, z, 0.47, 0.52, 0.42);
  return blend(belly, chest, 0.4);
};
const arm = (i: number, x: number, y: number, z: number) => {
  // One plump, even roll from shoulder to fingertips, a touch fuller at the hand. No wrist.
  const { shoulder, elbow, hand } = JOINTS;
  const upper = limb(x, y, z, shoulder[i], elbow[i], ARM_WIDTH[0], ARM_WIDTH[1]);
  const lower = limb(x, y, z, elbow[i], hand[i], ARM_WIDTH[1], ARM_WIDTH[2]);
  return blend(upper, lower, 0.1);
};
const leg = (i: number, x: number, y: number, z: number) => {
  const { hip, knee } = JOINTS;
  const thigh = limb(x, y, z, hip[i], knee[i], 0.285, 0.265);
  const shin = hypot(x - knee[i].x, max(0, abs(y - 0.31) - 0.12), z - 0.01) - 0.255;
  const foot = ellipsoid(x - knee[i].x - side(i) * 0.015, y - 0.17, z - 0.085, 0.285, 0.185, 0.355);
  // Flat soles
  return max(blend(blend(thigh, shin, 0.1), foot, 0.14), 0.0 - y);
};

const parts = (x: number, y: number, z: number) => {
  // Only the near limb matters on each side.
  const i = x > CX ? 1 : 0;
  return { i, t: torso(x, y, z), a: arm(i, x, y, z), l: leg(i, x, y, z) };
};
const body = (x: number, y: number, z: number) => {
  const i = x > CX ? 1 : 0;
  return blend(blend(torso(x, y, z), arm(i, x, y, z), 0.12), leg(i, x, y, z), 0.13);
};

export const sculptBody = () => sculpt(body, {
  cell: 0.034, low: [-1.62, -0.07, -0.72], high: [1.65, 2.18, 0.72],
  bind: (p) => {
    const { i: s, t, a, l } = parts(p.x, p.y, p.z);
    // Compared with both neighbours, so a hip never follows an arm.
    const onArm = smooth(min(t, l) - a, -0.05, 0.2), onLeg = smooth(min(t, a) - l, -0.05, 0.16) * (1 - onArm);
    const { shoulder, hand } = JOINTS;
    const reach = ((p.x - shoulder[s].x) * (hand[s].x - shoulder[s].x) + (p.y - shoulder[s].y) * (hand[s].y - shoulder[s].y)) / (ARM_LENGTH * ARM_LENGTH);
    const past = onArm > onLeg ? smooth(reach, 0.26, 0.78) : 1 - smooth(p.y, 0.31, 0.53);
    const w = max(onArm, onLeg), [upper, lower] = onArm > onLeg ? [ARM[s], FOREARM[s]] : [THIGH[s], SHIN[s]];
    return { bones: [TORSO, upper, lower, 0], weights: [1 - w, w * (1 - past), w * past, 0] };
  },
});

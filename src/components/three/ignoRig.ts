import * as THREE from "three";
import { gsap } from "gsap";
import { ARM, ARM_ANGLE, BONE_COUNT, FOREARM, JOINTS, NECK, SHIN, THIGH, TORSO } from "./ignoJoints";
import type { IgnoModel, Spot } from "./ignoModel";
import { bodySkin, flameSkin, LIMB_WIDTHS, LIMBS } from "./ignoSkin";

/**
 * Makes Igno move. His shape is sculpted by scripts/mascot; here he gets bones,
 * eyes that look around, a flame that licks, and all his poses.
 */
const FORWARD = new THREE.Vector3(0, 0, 1);

export type IgnoMove = "hop" | "spin" | "flip" | "dizzy" | "wave";
export const IGNO_MOVES: IgnoMove[] = ["hop", "spin", "dizzy", "flip", "wave"];

/** Glossy bead, for the eyes. */
const bead = (color: string, size: [number, number, number], at: [number, number, number] = [0, 0, 0]) => {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 20),
    new THREE.MeshPhysicalMaterial({ color, roughness: 0.22, clearcoat: 0.6, clearcoatRoughness: 0.15, emissive: color, emissiveIntensity: 0.22 })
  );
  m.scale.set(...size);
  m.position.set(...at);
  return m;
};
/** Soft dark patch under his feet. */
function groundShadow() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const c = canvas.getContext("2d")!, g = c.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, "rgba(0,14,18,0.95)");
  g.addColorStop(0.45, "rgba(0,14,18,0.75)");
  g.addColorStop(1, "rgba(0,14,18,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 2.1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false, toneMapped: false, fog: false })
  );
  m.position.set(0.22, 0.06, 0.05);
  m.raycast = () => {};
  return m;
}
/** Teardrop spark. */
const spark = (height: number) => {
  const outline = Array.from({ length: 19 }, (_, i) => {
    const t = i / 18;
    return new THREE.Vector2(Math.sin(Math.PI * t ** 0.62) * (1 - t) ** 0.35 * 0.34 * height, (t - 0.4) * height);
  });
  return new THREE.LatheGeometry(outline, 28);
};
/** A spot on the head, turned to face the way the surface does. */
const placed = ({ at, out }: Spot, forward = 0) => {
  const g = new THREE.Group();
  g.position.set(...at);
  g.quaternion.setFromUnitVectors(FORWARD, new THREE.Vector3(...out).lerp(FORWARD, forward).normalize());
  return g;
};

export class IgnoRig {
  readonly object = new THREE.Group();
  /** Anything the choreography wants to steer. */
  readonly pose = { run: 0, y: 0, turn: 0, flip: 0, roll: 0, squash: 1, flat: 0, armsUp: 0, wave: 0, shock: 0, fly: 0, hero: 0, lift: 0, heat: 0,
    /** Seated, hands out in front. `type` moves the hands. Reactions leave both alone. */
    sit: 0, type: 0,
    /** Hauling something along behind him, while he runs. */
    tow: 0,
    /** Points his left hand (on the viewer's right) out to the side. `aim` is the angle from hanging straight down. */
    point: 0, aim: 1.5 };
  readonly look = new THREE.Vector2();

  /** Grounds him. Fades as he leaves the floor. */
  readonly shadow = groundShadow();
  /** Anything fixed to these moves with him. The fest page dresses him. */
  readonly body = new THREE.Group();
  readonly head = new THREE.Bone();
  readonly bones = Array.from({ length: BONE_COUNT }, () => new THREE.Bone());
  private eyes: { group: THREE.Group; pupil: THREE.Group }[] = [];
  private sparks: THREE.Object3D[] = [];
  private brows: THREE.Object3D[] = [];
  private mouth = new THREE.Group();
  private mouthDepth = 0;
  private glowing: { material: THREE.MeshStandardMaterial; base: number }[] = [];
  private time = { value: 0 };
  private sway = { value: 1 };
  private phase = 0;
  private nextBlink = 2;
  private eased = new THREE.Vector2();
  private busy?: gsap.core.Timeline;
  private hinge = new THREE.Vector3();
  private turnUp = new THREE.Quaternion();
  /** Where each limb is right now, for the skin's folds: upper arms, forearms, legs. */
  private limbFrom = Array.from({ length: LIMBS }, () => new THREE.Vector4());
  private limbTo = Array.from({ length: LIMBS }, () => new THREE.Vector4());
  private from = new THREE.Vector3();
  private to = new THREE.Vector3();

  constructor(model: IgnoModel) {
    /* Body */
    const { bones } = this, torso = bones[TORSO];
    const attach = (child: number, parent: number, at: THREE.Vector3, parentAt = new THREE.Vector3()) => {
      bones[child].position.copy(at).sub(parentAt);
      bones[parent].add(bones[child]);
    };
    [0, 1].forEach((i) => {
      attach(ARM[i], TORSO, JOINTS.shoulder[i]);
      attach(FOREARM[i], ARM[i], JOINTS.elbow[i], JOINTS.shoulder[i]);
      attach(THIGH[i], TORSO, JOINTS.hip[i]);
      attach(SHIN[i], THIGH[i], JOINTS.knee[i], JOINTS.hip[i]);
    });
    this.head.position.copy(NECK);
    torso.add(this.head);
    this.body.add(torso);
    this.object.add(this.body, this.shadow);

    const skin = new THREE.SkinnedMesh(model.parts.body, this.glow(bodySkin(this.limbFrom, this.limbTo)));
    skin.frustumCulled = false;
    skin.castShadow = true;
    this.body.add(skin);
    this.body.updateMatrixWorld(true);
    skin.bind(new THREE.Skeleton(bones));

    /* Head */
    const { parts } = model, { head } = this;
    const flame = this.glow(flameSkin(this.time, this.sway));
    for (const part of [parts.gold, parts.red]) {
      const m = new THREE.Mesh(part, flame);
      m.castShadow = true;
      head.add(m);
    }

    /* Face */
    for (const spot of model.eyes) {
      const group = placed(spot), pupil = new THREE.Group();
      group.add(bead("#FFF8EF", [0.3, 0.345, 0.085]), pupil);
      pupil.position.z = 0.05;
      pupil.add(bead("#4E0D0A", [0.212, 0.25, 0.06]), bead("#8E2015", [0.135, 0.12, 0.03], [0.01, -0.09, 0.04]), bead("#FFFFFF", [0.068, 0.076, 0.03], [-0.075, 0.095, 0.05]), bead("#FFFFFF", [0.028, 0.03, 0.02], [0.08, -0.1, 0.058]));
      head.add(group);
      this.eyes.push({ group, pupil });
    }
    const browShape = new THREE.TorusGeometry(0.17, 0.027, 10, 24, 1.25).rotateZ(Math.PI / 2 - 0.625).translate(0, -0.15, 0.015);
    model.brows.forEach((spot, i) => {
      const brow = placed(spot), stroke = new THREE.Mesh(browShape, new THREE.MeshStandardMaterial({ color: "#D9601C", roughness: 0.5, emissive: "#D9601C", emissiveIntensity: 0.2 }));
      stroke.rotation.z = i ? 0.1 : -0.1;
      brow.add(stroke);
      brow.userData.y = brow.position.y;
      head.add(brow);
      this.brows.push(brow);
    });
    this.mouth.position.set(...model.mouth);
    this.mouthDepth = model.mouth[2];
    const lips = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.35, clearcoat: 0.3 });
    for (const part of [parts.mouth, parts.teeth, parts.tongue]) {
      const m = new THREE.Mesh(part, lips);
      m.position.copy(this.mouth.position).negate();
      this.mouth.add(m);
    }
    head.add(this.mouth);

    /* Sparks */
    const sparkSkin = this.glow(new THREE.MeshPhysicalMaterial({ color: "#F88A2E", roughness: 0.45, emissive: "#F88A2E", emissiveIntensity: 0.35 }));
    for (const [height, x, y] of [[0.42, 0.3, 3.95], [0.25, 0.62, 3.6]]) {
      const m = new THREE.Mesh(spark(height), sparkSkin);
      m.position.set(x, y, -0.2);
      m.userData.y = y;
      head.add(m);
      this.sparks.push(m);
    }
  }

  private glow(material: THREE.MeshStandardMaterial) {
    this.glowing.push({ material, base: material.emissiveIntensity });
    return material;
  }

  stop() {
    this.busy?.kill();
  }

  /** Where a hand is, in `object`'s own space. Good after `update`. */
  hand(i: 0 | 1, out: THREE.Vector3) {
    const { x, y, z } = this.limbTo[2 + i];
    this.body.updateMatrix();
    return out.set(x, y, z).applyMatrix4(this.body.matrix);
  }

  /** Plays a reaction. A new one interrupts whatever was running. */
  play(move: IgnoMove) {
    const p = this.pose;
    this.busy?.kill();
    Object.assign(p, { y: 0, flip: 0, roll: 0, squash: 1, flat: 0, armsUp: 0, wave: 0, shock: 0, run: 0, fly: 0, hero: 0, lift: 0, heat: 0 });
    p.turn %= Math.PI * 2;
    const t = (this.busy = gsap.timeline());
    const crouch = () => t.to(p, { squash: 0.78, duration: 0.13, ease: "power2.out" });
    const land = () => t.to(p, { squash: 0.8, armsUp: 0, duration: 0.08 }).to(p, { squash: 1, shock: 0, duration: 0.55, ease: "elastic.out(1, 0.45)" });
    if (move === "hop") {
      crouch().set(p, { shock: 1 }).to(p, { y: 1.3, squash: 1.12, armsUp: 1, duration: 0.26, ease: "power2.out" }).to(p, { y: 0, squash: 1, duration: 0.24, ease: "power2.in" });
      land();
    } else if (move === "flip") {
      crouch().to(p, { y: 2, squash: 1.1, armsUp: 0.8, duration: 0.34, ease: "power2.out" }).to(p, { flip: -Math.PI * 2, duration: 0.66, ease: "sine.inOut" }, "<").to(p, { y: 0, duration: 0.32, ease: "power2.in" }, "<0.34").set(p, { flip: 0 });
      land();
    } else if (move === "spin") {
      crouch().to(p, { turn: "+=" + Math.PI * 4, armsUp: 0.55, squash: 1.05, duration: 1.05, ease: "power3.inOut" });
      land();
    } else if (move === "dizzy") {
      t.set(p, { shock: 1 }).to(p, { squash: 0.7, duration: 0.09 }).to(p, { squash: 1, duration: 0.4, ease: "elastic.out(1, 0.4)" });
      for (const r of [0.24, -0.2, 0.15, -0.1, 0.05, 0]) t.to(p, { roll: r, duration: 0.17, ease: "sine.inOut" }, r === 0.24 ? 0.12 : ">");
      t.to(p, { shock: 0, duration: 0.2 });
    } else {
      t.to(p, { wave: 1, duration: 0.25, ease: "back.out(2)" }).to(p, { wave: 0, duration: 0.3 }, "+=1.5");
    }
    p.turn = Math.abs(p.turn) < 1e-3 ? 0 : p.turn;
    return t;
  }

  update(dt: number) {
    const { pose: p, time } = this;
    time.value += dt;
    const t = time.value;
    this.sway.value = 1 + p.run * 1.6 + p.heat * 1.2;
    for (const g of this.glowing) g.material.emissiveIntensity = g.base + p.heat * 0.22;
    this.phase += dt * 15 * p.run;
    const s = Math.sin(this.phase), c = Math.cos(this.phase);
    const still = 1 - Math.max(p.run, p.fly, p.hero);
    // fly: fist-first, legs trailing. hero: one fist and one knee on the ground.
    const lean = p.fly * 0.8 + p.hero * 0.75;
    this.eased.lerp(this.look, 1 - Math.exp(-dt * 7));

    this.body.position.y = p.y + Math.abs(s) * 0.26 * p.run - p.hero * 0.12;
    this.body.rotation.set(0.2 * p.run + 0.24 * p.tow + lean, p.turn, p.roll + s * 0.05 * p.run);
    this.body.position.y -= p.sit * 0.42; // hips down to the seat
    if (p.flip) {
      // Turn over around the middle of the body rather than the feet.
      this.body.rotation.x += p.flip;
      this.body.position.y += 2.4 * (1 - Math.cos(p.flip));
      this.body.position.z = -2.4 * Math.sin(p.flip);
    } else this.body.position.z = 0;
    const wide = 1 / Math.sqrt(p.squash);
    const breath = 1 + Math.sin(t * 2.1) * 0.008 * still;
    this.body.scale.set(wide * (1 + p.flat * 0.16), p.squash * breath * (1 + p.flat * 0.06), wide * (1 - p.flat * 0.62));

    const height = this.body.position.y + p.hero * 0.12;
    this.shadow.material.opacity = (1 - p.fly) * (1 - p.heat) * Math.max(0, 1 - height / 1.4);
    this.shadow.scale.setScalar(1 + height * 0.25);

    const { bones } = this;
    for (let i = 0; i < 2; i++) {
      const k = i ? -1 : 1, out = i ? 1 : -1;

      /* Legs. Positive knee folds the foot back. */
      const stride = -s * k, kneeling = i;
      const thigh = bones[THIGH[i]], shin = bones[SHIN[i]];
      thigh.rotation.x = stride * 0.95 * p.run + p.fly * (0.25 + k * 0.14) + p.hero * (kneeling ? -0.45 : -1.75) - p.armsUp * 0.35 * (i ? 1 : 0.3) - p.sit * 1.42;
      thigh.rotation.z = out * (p.flat * 0.5 + p.hero * 0.22 + p.armsUp * 0.12);
      shin.rotation.x = p.run * (0.35 + 0.75 * Math.max(0, c * k)) + p.fly * (i ? 0.5 : 0.15) + p.hero * (kneeling ? 1.75 : 1.0) + p.armsUp * (i ? 0.8 : 0.35) + p.sit * 0.3;

      /* Arms. `raise` is the angle from hanging, `swing` is forward (-) and back (+). */
      const punch = i ? 1 : 0, waving = i ? p.wave : 0;
      const mix = THREE.MathUtils.lerp;
      let raise = 0.4 + Math.sin(t * 2.1 + i) * 0.03 * still, swing = -0.05, bend = 0.18, curl = 0;
      const to = (w: number, r: number, sw: number, be: number, cu = 0) => {
        raise = mix(raise, r, w); swing = mix(swing, sw, w); bend = mix(bend, be, w); curl = mix(curl, cu, w);
      };
      to(p.run, 0.66, s * k * 0.85, 0.8);
      to(p.sit, 0.3, -1.05 + p.type * Math.max(0, Math.sin(t * 13 + i * 2.6)) * 0.12, 0.35, -0.3);
      to(p.armsUp, 1.55, -0.35, 0.15, 0.45);
      to(p.flat, 1.45, -0.2, 0.1, 0.2);
      to(p.fly, punch ? 0.12 : 0.72, punch ? -2.25 : 0.3, punch ? 0 : 0.1);
      to(p.hero, punch ? 0.08 : 1.15, punch ? -1.0 : 0.95, punch ? 0.35 : 0.1);
      to(p.tow, 0.42, 1.05, 0.3);
      if (i) to(p.point, p.aim, 0, 0.04);
      to(waving, 1.5, -0.45, 0.1, 0.75 + Math.sin(t * 10) * 0.42);
      bones[ARM[i]].rotation.set(swing, 0, out * (raise - ARM_ANGLE));
      // The elbow hinges across the arm as it was sculpted, not along world axes.
      this.hinge.set(Math.cos(ARM_ANGLE), out * Math.sin(ARM_ANGLE), 0);
      bones[FOREARM[i]].quaternion.setFromAxisAngle(this.hinge, -bend).premultiply(this.turnUp.setFromAxisAngle(FORWARD, out * curl));

      const { shoulder, elbow, hand, hip, knee } = JOINTS, { from, to: end } = this;
      const limb = (slot: number, [a, b]: readonly [number, number]) => {
        this.limbFrom[slot].set(from.x, from.y, from.z, a);
        this.limbTo[slot].set(end.x, end.y, end.z, b);
      };
      from.copy(shoulder[i]);
      end.subVectors(elbow[i], shoulder[i]).applyQuaternion(bones[ARM[i]].quaternion).add(from);
      limb(i, LIMB_WIDTHS[0]);
      from.copy(end);
      end.subVectors(hand[i], elbow[i]).applyQuaternion(bones[FOREARM[i]].quaternion).applyQuaternion(bones[ARM[i]].quaternion).add(from);
      limb(2 + i, LIMB_WIDTHS[1]);
      from.copy(hip[i]);
      end.subVectors(knee[i], hip[i]).applyQuaternion(thigh.quaternion).add(from);
      limb(4 + i, LIMB_WIDTHS[2]);
    }

    this.head.rotation.set(
      -this.eased.y * 0.16 * still + Math.sin(this.phase * 2) * 0.05 * p.run - 0.14 * p.run - p.fly * 0.62 + p.hero * (0.1 - p.lift * 0.85),
      this.eased.x * 0.42 * still,
      Math.sin(t * 1.3) * 0.022 * still - s * 0.06 * p.run + p.wave * 0.1 - p.roll * 0.6
    );

    this.nextBlink -= dt;
    if (this.nextBlink < -0.13) this.nextBlink = 2 + Math.random() * 3.5;
    const lid = this.nextBlink < 0 && p.shock < 0.5 ? 0.12 : 1;
    this.eyes.forEach(({ group, pupil }) => {
      group.scale.set(1 + p.shock * 0.1, lid * (1 + p.shock * 0.14), 1);
      pupil.position.set(this.eased.x * 0.06, this.eased.y * 0.045, 0.05);
      pupil.scale.set(1 - p.shock * 0.28, 1 - p.shock * 0.28, 1);
    });
    // Surprised: a small round "o". Nudged forward so it does not sink into the curve of his face.
    this.mouth.scale.set(1 - p.shock * 0.42, 1 + p.shock * 0.12, 1);
    this.mouth.position.z = this.mouthDepth + p.shock * 0.035;
    for (const brow of this.brows) brow.position.y = brow.userData.y + p.shock * 0.07;
    this.sparks.forEach((spark, i) => {
      const k = (t * 0.55 + i * 0.45) % 1;
      spark.position.y = spark.userData.y - 0.12 + k * 0.55;
      spark.scale.setScalar(Math.sin(Math.min(1, k * 1.15) * Math.PI) * 1.05 + 0.01);
    });
  }
}

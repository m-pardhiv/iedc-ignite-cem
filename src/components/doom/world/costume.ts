import * as THREE from "three";
import { ARM_ANGLE, FOREARM, side } from "@/components/three/ignoJoints";
import type { IgnoRig } from "@/components/three/ignoRig";
import type { IgnoModel } from "@/components/three/ignoModel";
import { haloTexture } from "@/components/three/models";
import { bronze, iron } from "./iron";
import { EYE, maskGeometry, maskMaterial } from "./mask";

/** Where a point of the cloak hangs: `a` runs round his back from -1 to 1, `v` from his neck (0) to the hem (1). */
const HANG = `
  uniform float uTime, uLift, uWind, uOpen;
  vec3 hang(float a, float v){
    // Wrapped round him, it covers his arms. When he lifts them it is swept back.
    float turn = a * mix(1.98 + 0.1 * v, 1.2, uOpen);
    float fold = sin(a * 17.0 + sin(a * 5.0) * 1.4) * 0.085 + sin(a * 31.0 + 1.0) * 0.022;
    float wave = sin(uTime * 0.9 + a * 3.0 - v * 4.5) * 0.026 + sin(uTime * 1.5 - a * 5.0 - v * 7.0) * 0.009;
    float r = 0.48 + 0.5 * smoothstep(0.0, 0.26, v) + 0.46 * pow(v, 1.2) + fold * smoothstep(0.04, 0.6, v) + wave * v * (1.0 + uWind * 2.2);
    vec3 p = vec3(sin(turn) * r, 1.6 - 1.54 * pow(v, 1.5), -cos(turn) * r * 0.9);
    // Falling, the air gets under it.
    float l = uLift * v * v;
    p.y += l * (0.95 + 0.16 * sin(uTime * 9.0 + a * 6.0));
    p.z -= l * 0.75;
    p.x *= 1.0 + l * 0.35;
    p.z -= uWind * v * v * (0.14 + 0.03 * sin(uTime * 1.1 + a * 2.0));
    return p;
  }`;

function cloak(uniforms: Record<string, THREE.IUniform>) {
  const geo = new THREE.PlaneGeometry(2, 1, 96, 40);
  const mat = new THREE.MeshStandardMaterial({ color: "#2a7453", roughness: 0.78, envMapIntensity: 0.7, side: THREE.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec2 vHang;${HANG}`)
      .replace("#include <beginnormal_vertex>", `
        float a = position.x, v = 0.5 - position.y;
        vec3 at = hang(a, v);
        vec3 objectNormal = normalize(cross(at - hang(a, v + 0.012), hang(a + 0.01, v) - at));`)
      .replace("#include <begin_vertex>", "vec3 transformed = at; vHang = vec2(a, v);");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vHang;")
      .replace("#include <color_fragment>", `#include <color_fragment>
        // Worn through at the hem, with a dull gold band above it, and lined in ember red.
        float torn = 0.955 + 0.03 * sin(vHang.x * 41.0) + 0.022 * sin(vHang.x * 97.0 + 2.0);
        if (vHang.y > torn) discard;
        float band = smoothstep(0.012, 0.004, abs(vHang.y - 0.86)) + smoothstep(0.012, 0.004, abs(abs(vHang.x) - 0.955));
        if (gl_FrontFacing) diffuseColor.rgb = vec3(0.16, 0.022, 0.012);
        else diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.45 * smoothstep(0.6, 1.0, vHang.y)), vec3(0.55, 0.27, 0.07), min(1.0, band));`);
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  // The light only needs a rough cone of it.
  mesh.customDepthMaterial = (() => {
    const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
    d.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>${HANG}`).replace("#include <begin_vertex>", "vec3 transformed = hang(position.x, 0.5 - position.y);");
    };
    return d;
  })();
  return mesh;
}

/** Dresses Igno for the end of the world: iron mask, green cloak, bronze clasps and iron cuffs. He is still himself underneath. */
export class Costume {
  /** Steered by the choreography. `off` takes the mask from his face (0) to floating beside him (1). */
  readonly pose = { off: 0, lift: 0, wind: 0.25, furnace: 0.45, eyes: 0.35 };
  readonly mask = new THREE.Group();
  private furnace = { value: 0.4 };
  private cloth = { uTime: { value: 0 }, uLift: { value: 0 }, uWind: { value: 0 }, uOpen: { value: 0 } };
  private burning: THREE.SpriteMaterial[] = [];
  private magic: THREE.SpriteMaterial;

  constructor(private rig: IgnoRig, model: IgnoModel) {
    const metal = iron("#87918e", { metalness: 0.7, bumpScale: 0.5 }), gold = bronze();
    /* Mask */
    const face = new THREE.Mesh(maskGeometry([model.parts.gold, model.parts.red]), maskMaterial(this.furnace));
    face.castShadow = true;
    this.mask.add(face);
    for (const x of [-EYE.x, EYE.x]) {
      const m = new THREE.SpriteMaterial({ map: haloTexture(), color: "#ff7a2a", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 });
      const s = new THREE.Sprite(m);
      s.position.set(x, EYE.y, 1.12);
      s.scale.set(1.15, 0.62, 1);
      s.raycast = () => {};
      this.burning.push(m);
      this.mask.add(s);
    }
    this.magic = new THREE.SpriteMaterial({ map: haloTexture(), color: "#3dff9a", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 });
    const aura = new THREE.Sprite(this.magic);
    aura.position.set(0, 0.85, 0.2);
    aura.scale.setScalar(4);
    aura.raycast = () => {};
    this.mask.add(aura);
    rig.head.add(this.mask);

    /* Cloak, with a rolled collar and two clasps joined by a chain */
    rig.body.add(cloak(this.cloth));
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.15, 16, 56).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#2a7453", roughness: 0.78 }));
    collar.position.set(0.03, 1.46, 0);
    collar.scale.set(1.04, 1, 0.92);
    collar.castShadow = true;
    rig.body.add(collar);
    for (const i of [0, 1]) {
      const clasp = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.07, 32).rotateX(Math.PI / 2), gold), stud = new THREE.Mesh(new THREE.SphereGeometry(0.095, 18, 14), metal);
      clasp.position.set(0.03 + side(i) * 0.4, 1.31, 0.47);
      clasp.rotation.set(-0.35, side(i) * 0.55, 0);
      stud.position.z = 0.03;
      stud.scale.z = 0.5;
      clasp.add(stud);
      rig.body.add(clasp);
    }
    const links = 9, chain = new THREE.InstancedMesh(new THREE.TorusGeometry(0.042, 0.016, 8, 16), metal, links), o = new THREE.Object3D();
    for (let i = 0; i < links; i++) {
      const t = (i + 0.5) / links * 2 - 1;
      o.position.set(0.03 + t * 0.3, 1.27 - (1 - t * t) * 0.15, 0.54 + (1 - t * t) * 0.07);
      o.rotation.set(i % 2 ? Math.PI / 2 : 0, 0, t * 0.7);
      o.scale.set(1.35, 1, 1);
      o.updateMatrix();
      chain.setMatrixAt(i, o.matrix);
    }
    rig.body.add(chain);

    /* Cuffs */
    const cuff = new THREE.LatheGeometry([[0.27, -0.12], [0.31, -0.13], [0.325, -0.09], [0.3, -0.05], [0.31, 0.06], [0.35, 0.1], [0.37, 0.15], [0.33, 0.16]].map(([r, y]) => new THREE.Vector2(r, y)), 36);
    for (const i of [0, 1]) {
      const m = new THREE.Mesh(cuff, metal);
      m.position.set(side(i) * Math.sin(ARM_ANGLE) * 0.17, -Math.cos(ARM_ANGLE) * 0.17, 0);
      m.rotation.z = side(i) * ARM_ANGLE;
      m.castShadow = true;
      rig.bones[FOREARM[i]].add(m);
    }
  }

  update(dt: number) {
    const { pose: p, cloth } = this, off = p.off, t = (cloth.uTime.value += dt);
    cloth.uLift.value = p.lift;
    cloth.uWind.value = p.wind;
    const { armsUp, wave, point, fly } = this.rig.pose;
    cloth.uOpen.value = Math.min(1, Math.max(armsUp * 1.2, wave, point, fly));
    this.furnace.value = p.furnace + Math.sin(t * 7) * 0.04 + Math.sin(t * 11.3) * 0.03;
    // Out from his face first, then round to his side.
    const out = Math.min(1, off * 2.2), aside = THREE.MathUtils.smoothstep(off, 0.3, 1);
    this.mask.position.set(aside * 1.95, aside * -0.5 + Math.sin(t * 1.1) * 0.03 * aside, out * 0.55 + aside * 0.1);
    this.mask.rotation.set(aside * -0.08, aside * -0.42 + Math.sin(t * 0.7) * 0.05 * aside, aside * -0.14);
    this.mask.scale.setScalar(1 - aside * 0.12);
    this.burning.forEach((m) => { m.opacity = p.eyes * (0.86 + 0.14 * Math.sin(t * 9)) * (1 - off * 0.75); });
    this.magic.opacity = off * (0.34 + 0.06 * Math.sin(t * 5));
  }
}

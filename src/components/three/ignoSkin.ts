import * as THREE from "three";
import { ARM_WIDTH, NECK, SKIN, SKULL } from "./ignoJoints";

/**
 * The soft vinyl Igno is made of, matched to the poster: shade turns orange
 * rather than grey, and the edges glow as if lit from within. Head and body
 * share it, so they read as one character.
 */
export const LIMBS = 6;

type Shader = THREE.WebGLProgramParametersWithUniforms;

const FINISH = {
  "#include <emissivemap_fragment>": `#include <emissivemap_fragment>
    totalEmissiveRadiance *= diffuseColor.rgb;
    float edge = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.6);
    totalEmissiveRadiance += vec3(1.0, 0.5, 0.14) * edge * 0.36;`,
  "#include <opaque_fragment>": `outgoingLight *= mix(vec3(1.22, 0.76, 0.5), vec3(1.0), smoothstep(0.08, 0.6, luminance(outgoingLight)));
    // Strong light would fade the skin towards white. Easing off the brightest part keeps head and body the same gold.
    float peak = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b));
    if (peak > 0.66) outgoingLight *= (0.66 + 0.3 * (1.0 - exp((0.66 - peak) / 0.42))) / peak;
    // A clear light side and dark side, lit from the upper left like the poster, so every form reads as round.
    float facing = dot(normal, normalize(vec3(-0.5, 0.62, 0.6)));
    outgoingLight *= mix(vec3(0.62, 0.38, 0.22), vec3(1.0), smoothstep(-0.5, 0.72, facing));
    outgoingLight += diffuseColor.rgb * vec3(0.3, 0.26, 0.16) * smoothstep(0.72, 1.0, facing);
    #include <opaque_fragment>`,
};
const edit = (source: string, changes: Record<string, string>) =>
  Object.entries(changes).reduce((s, [from, to]) => s.replace(from, to), source);

const vinyl = (extra: THREE.MeshPhysicalMaterialParameters, change: (shader: Shader) => void) => {
  const material = new THREE.MeshPhysicalMaterial({
    roughness: 0.62, specularIntensity: 0.45, envMapIntensity: 0.8, sheen: 0.12, sheenRoughness: 0.5, sheenColor: new THREE.Color("#FF9A3C"),
    emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.2, ...extra,
  });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = edit(shader.fragmentShader, FINISH);
    change(shader);
  };
  return material;
};

/** For the head. Colours come from the sculpt, and the flames lick upwards. */
export function flameSkin(time: { value: number }, sway: { value: number }) {
  const material = vinyl({ vertexColors: true }, (shader) => {
    shader.uniforms.uTime = time;
    shader.uniforms.uSway = sway;
    shader.vertexShader = edit(shader.vertexShader, {
      "#include <common>": "#include <common>\nuniform float uTime;\nuniform float uSway;",
      "#include <begin_vertex>": `#include <begin_vertex>
        float lick = pow(max(position.y - 1.6, 0.0), 1.5) * uSway;
        transformed.x += sin(uTime * 3.4 + position.y * 2.1) * 0.05 * lick;
        transformed.z += cos(uTime * 2.7 + position.y * 1.7) * 0.035 * lick;
        transformed.y += sin(uTime * 4.3 + position.x * 3.0) * 0.02 * lick;`,
    });
  });
  material.customProgramCacheKey = () => "igno-flame";
  return material;
}

const vec3 = (...v: number[]) => `vec3(${v.map((n) => n.toFixed(3)).join(", ")})`;

/**
 * For the body. The folds are worked out live from where his limbs, torso and
 * head are, so an arm resting on his side leaves a soft crease there and it
 * goes when he lifts it.
 */
export function bodySkin(limbFrom: THREE.Vector4[], limbTo: THREE.Vector4[]) {
  const material = vinyl({ color: SKIN }, (shader) => {
    shader.uniforms.uFrom = { value: limbFrom };
    shader.uniforms.uTo = { value: limbTo };
    shader.vertexShader = edit(shader.vertexShader, {
      "#include <common>": "#include <common>\nvarying vec3 vAt;\nvarying vec3 vOut;",
      "#include <skinnormal_vertex>": "#include <skinnormal_vertex>\nvOut = objectNormal;",
      "#include <skinning_vertex>": "#include <skinning_vertex>\nvAt = transformed;",
    });
    shader.fragmentShader = edit(shader.fragmentShader, {
      "#include <common>": `#include <common>
        varying vec3 vAt;
        varying vec3 vOut;
        uniform vec4 uFrom[${LIMBS}]; // xyz, radius
        uniform vec4 uTo[${LIMBS}];
        // How much a round form hides from a point facing it. Its own surface faces away, so it never shades itself.
        float hides(vec3 toCentre, float ratio) {
          return clamp(dot(normalize(vOut), normalize(toCentre)), 0.0, 1.0) * min(1.0, ratio * ratio);
        }
        float hidesEgg(vec3 centre, vec3 size) {
          return hides(centre - vAt, 1.0 / max(length((vAt - centre) / size), 0.001));
        }
        float folds() {
          float open = 1.0;
          for (int i = 0; i < ${LIMBS}; i++) {
            vec3 a = uFrom[i].xyz, ab = uTo[i].xyz - a;
            float t = clamp(dot(vAt - a, ab) / dot(ab, ab), 0.0, 1.0);
            vec3 d = a + ab * t - vAt;
            open *= 1.0 - hides(d, mix(uFrom[i].w, uTo[i].w, t) / max(length(d), 0.001));
          }
          open *= 1.0 - hidesEgg(vec3(0.03, 1.01, 0.03), vec3(0.64, 0.55, 0.56));
          open *= 1.0 - hidesEgg(vec3(0.03, 1.46, 0.0), vec3(0.47, 0.52, 0.42));
          // The big head shades his chest and shoulders, wherever they face.
          float under = length((vAt.xz - vec2(0.03, 0.1)) / vec2(1.15, 1.0));
          open *= 1.0 - 0.62 * smoothstep(${(NECK.y - 0.59).toFixed(3)}, ${(NECK.y + 0.04).toFixed(3)}, vAt.y) * (1.0 - smoothstep(0.6, 1.1, under));
          open *= 1.0 - 0.8 * hidesEgg(${vec3(NECK.x, NECK.y + SKULL.y, NECK.z)}, ${vec3(...SKULL.size)});
          return 1.0 - open * open;
        }`,
      // Last, so bright scene lights cannot wash the shadows out.
      "#include <opaque_fragment>": `outgoingLight *= mix(vec3(1.0), vec3(0.42, 0.2, 0.08), folds());
        #include <opaque_fragment>`,
    });
  });
  material.customProgramCacheKey = () => "igno-body";
  return material;
}

/** Radii of the upper arm, forearm and leg, for the folds. */
export const LIMB_WIDTHS = [[ARM_WIDTH[0], ARM_WIDTH[1]], [ARM_WIDTH[1], ARM_WIDTH[2]], [0.285, 0.265]] as const;

import * as THREE from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

/** Igno, sculpted ahead of time by scripts/mascot and packed into one file. */
export const IGNO_MODEL = "/models/igno.bin";

export type PartName = "body" | "gold" | "red" | "mouth" | "teeth" | "tongue";
export interface Spot { at: THREE.Vector3Tuple; out: THREE.Vector3Tuple }
export interface IgnoModel {
  parts: Record<PartName, THREE.BufferGeometry>;
  eyes: Spot[];
  brows: Spot[];
  mouth: THREE.Vector3Tuple;
}

interface Packed { count: number; stride: number; indices: number; vertex: [number, number]; index: [number, number] }

export class IgnoLoader extends THREE.Loader<IgnoModel> {
  load(url: string, onLoad: (model: IgnoModel) => void, onProgress?: (e: ProgressEvent) => void, onError?: (e: unknown) => void) {
    const file = new THREE.FileLoader(this.manager).setResponseType("arraybuffer");
    file.load(url, (data) => { MeshoptDecoder.ready.then(() => onLoad(unpack(data as ArrayBuffer))).catch((e) => onError?.(e)); }, onProgress, onError);
  }
}

function unpack(file: ArrayBuffer): IgnoModel {
  const start = 4 + new DataView(file).getUint32(0, true);
  const { parts, range, ...rest } = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, start - 4)));
  const bytes = ([at, length]: [number, number]) => new Uint8Array(file, start + at, length);
  const tint = new THREE.Color();
  const geometry = ({ count, stride, indices, vertex, index }: Packed) => {
    const raw = new Uint8Array(count * stride), order = new Uint32Array(indices);
    MeshoptDecoder.decodeVertexBuffer(raw, count, stride, bytes(vertex));
    MeshoptDecoder.decodeIndexBuffer(new Uint8Array(order.buffer), indices, 4, bytes(index));
    const view = new DataView(raw.buffer);
    const position = new Float32Array(count * 3), normal = new Float32Array(count * 3), color = new Float32Array(count * 3);
    const skinIndex = new Uint8Array(count * 4), skinWeight = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      const o = i * stride;
      for (let a = 0; a < 3; a++) {
        position[i * 3 + a] = (view.getInt16(o + a * 2, true) / 32767) * range;
        normal[i * 3 + a] = view.getInt8(o + 8 + a) / 127;
      }
      tint.setRGB(raw[o + 12] / 255, raw[o + 13] / 255, raw[o + 14] / 255, THREE.SRGBColorSpace).toArray(color, i * 3);
      if (stride === 24) for (let a = 0; a < 4; a++) {
        skinIndex[i * 4 + a] = raw[o + 16 + a];
        skinWeight[i * 4 + a] = raw[o + 20 + a] / 255;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(position, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
    g.setAttribute("color", new THREE.BufferAttribute(color, 3));
    if (stride === 24) {
      g.setAttribute("skinIndex", new THREE.BufferAttribute(skinIndex, 4));
      g.setAttribute("skinWeight", new THREE.BufferAttribute(skinWeight, 4));
    }
    g.setIndex(new THREE.BufferAttribute(order, 1));
    return g;
  };
  return { ...rest, parts: Object.fromEntries(Object.entries(parts as Record<string, Packed>).map(([name, p]) => [name, geometry(p)])) };
}

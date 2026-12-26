// Sculpts Igno and packs him into public/models/igno.bin. Run: npm run build:mascot
import { writeFileSync } from "node:fs";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import { createServer } from "vite";

const vite = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: "custom", logLevel: "error" });
const { sculptBody } = await vite.ssrLoadModule("/scripts/mascot/body.ts");
const { sculptHead } = await vite.ssrLoadModule("/scripts/mascot/head.ts");
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);

const RANGE = 4; // positions run from -4 to 4
const head = sculptHead();
const meta = { range: RANGE, parts: {}, eyes: head.eyes, brows: head.brows, mouth: head.mouth };
const chunks = [];
let size = 0;
const add = (bytes) => { const at = size; chunks.push(bytes); size += bytes.length; return [at, bytes.length]; };

for (const [name, m] of Object.entries({ body: sculptBody(), ...head.parts })) {
  let index = new Uint32Array(m.index);
  // Large plain areas need far fewer triangles. The golden head keeps all of its own, for the paint.
  // This is as far as they go before a large picture of him looks any different.
  if (name === "body" || name === "red") index = MeshoptSimplifier.simplify(index, new Float32Array(m.position), 3, 3000, 0.0006)[0];
  const [remap, count] = MeshoptEncoder.reorderMesh(index, true, true);
  const skinned = m.skinIndex.length > 0, stride = skinned ? 24 : 16;
  const bytes = new Uint8Array(count * stride), view = new DataView(bytes.buffer);
  for (let from = 0; from < remap.length; from++) {
    const to = remap[from];
    if (to === 0xffffffff) continue;
    const o = to * stride;
    for (let a = 0; a < 3; a++) {
      view.setInt16(o + a * 2, Math.round((m.position[from * 3 + a] / RANGE) * 32767), true);
      view.setInt8(o + 8 + a, Math.round(m.normal[from * 3 + a] * 127));
      view.setUint8(o + 12 + a, Math.round(Math.min(1, Math.max(0, m.color[from * 3 + a] ?? 1)) * 255));
    }
    if (skinned) for (let a = 0; a < 4; a++) {
      view.setUint8(o + 16 + a, m.skinIndex[from * 4 + a]);
      view.setUint8(o + 20 + a, Math.round(m.skinWeight[from * 4 + a] * 255));
    }
  }
  meta.parts[name] = {
    count, stride, indices: index.length,
    vertex: add(MeshoptEncoder.encodeVertexBuffer(bytes, count, stride)),
    index: add(MeshoptEncoder.encodeIndexBuffer(new Uint8Array(index.buffer), index.length, 4)),
  };
  console.log(name.padEnd(7), count, "points", index.length / 3, "triangles");
}
const json = Buffer.from(JSON.stringify(meta)), length = Buffer.alloc(4);
length.writeUInt32LE(json.length);
const file = Buffer.concat([length, json, ...chunks]);
writeFileSync("public/models/igno.bin", file);
console.log("igno.bin", Math.round(file.length / 1024), "KB");
await vite.close();
process.exit(0);

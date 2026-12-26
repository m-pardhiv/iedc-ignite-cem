// Makes the portraits the site loads from the originals. Run: node scripts/optimize-team-images.mjs
import { mkdir, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const from = "src/assets/images", to = `${from}/team`;
/** The largest a portrait is ever shown, on a sharp screen. The widest crop shows only 64% of the photo. */
const WIDTH = 760;
await mkdir(to, { recursive: true });
for (const name of ["rahul", "ishma", "pardhiv", "dany", "AMAN", "suhail", "niveditha", "gaori", "abhin", "akhil", "SAJI", "devi-dath"]) {
  const input = `${from}/${name}.jpg`, output = `${to}/${name.toLowerCase()}.webp`;
  await sharp(input).rotate().resize({ width: WIDTH, withoutEnlargement: true }).webp({ quality: 86, effort: 5 }).toFile(output);
  const [a, b] = await Promise.all([stat(input), stat(output)]);
  console.log(path.basename(output).padEnd(18), Math.round(a.size / 1024), "->", Math.round(b.size / 1024), "KB");
}
// The mark in the header and footer, and the icon of the browser tab. The original has wide empty edges,
// so it is cut to the smallest circle that holds the whole bulb with its rays.
const { data, info } = await sharp(`${from}/logo.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const dots = [];
for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (data[(y * info.width + x) * 4 + 3] > 40) dots.push([x, y]);
let cx = info.width / 2, cy = info.height / 2, r = 0;
for (let step = 0.5; step > 1e-4; step *= 0.97) {
  let far = dots[0];
  r = 0;
  for (const d of dots) { const l = Math.hypot(d[0] - cx, d[1] - cy); if (l > r) { r = l; far = d; } }
  cx += (far[0] - cx) * step * 0.2;
  cy += (far[1] - cy) * step * 0.2;
}
const mark = (room) => {
  const half = Math.round(r * room);
  return sharp(`${from}/logo.png`).extract({ left: Math.round(cx) - half, top: Math.round(cy) - half, width: half * 2, height: half * 2 });
};
await mark(1.05).resize(180).webp({ quality: 92, alphaQuality: 100 }).toFile(`${from}/logo.webp`);
// The tab can be dark or light, so the icon brings its own white circle.
const disc = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192"><circle cx="96" cy="96" r="96" fill="#fff"/></svg>');
await sharp(disc).composite([{ input: await mark(1.03).resize(192).png().toBuffer() }]).png({ compressionLevel: 9 }).toFile("public/favicon.png");

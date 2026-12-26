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
// The mark in the header and footer, never more than 60 pixels wide.
await sharp(`${from}/logo.png`).resize({ width: 180 }).webp({ quality: 92, alphaQuality: 100 }).toFile(`${from}/logo.webp`);

import { BUCKET, photoUrl } from "@/lib/eventsData";
import { ask, supabase } from "./client";

/** A problem worth showing as it is. */
export class PhotoProblem extends Error {}

async function open(file: Blob) {
  try {
    return await createImageBitmap(file);
  } catch {
    throw new PhotoProblem(/hei[cf]/i.test(`${file.type} ${(file as File).name ?? ""}`)
      ? "is an iPhone HEIC photo, which this browser can't read. Save it as a JPG first."
      : "couldn't be read. Use a JPG, PNG or WebP picture.");
  }
}

function canvas(w: number, h: number) {
  const el = Object.assign(document.createElement("canvas"), { width: w, height: h }), c = el.getContext("2d")!;
  c.imageSmoothingQuality = "high";
  c.fillStyle = "#fff"; // shows through see-through pictures
  c.fillRect(0, 0, w, h);
  return { el, c };
}

async function pack(el: HTMLCanvasElement): Promise<Blob> {
  const as = (type: string) => new Promise<Blob | null>((done) => el.toBlob(done, type, 0.84));
  const webp = await as("image/webp"); // some browsers hand back a huge PNG instead
  const out = webp?.type === "image/webp" ? webp : await as("image/jpeg");
  if (!out) throw new PhotoProblem("couldn't be prepared. Try a smaller picture.");
  return out;
}

async function send(picture: Blob): Promise<string> {
  const name = `${crypto.randomUUID()}.${picture.type === "image/webp" ? "webp" : "jpg"}`;
  await ask(supabase.storage.from(BUCKET).upload(name, picture, { contentType: picture.type, cacheControl: "31536000" }));
  const src = `up:${name}`, img = new Image();
  // Not done until it can be seen, so the page never shows an empty frame.
  await new Promise((seen) => { img.onload = img.onerror = seen; img.src = photoUrl(src); });
  return src;
}

/** Shrinks a photo to a size that loads quickly, then stores it. */
export async function uploadPhoto(file: Blob, longest = 1600) {
  const img = await open(file), k = Math.min(1, longest / Math.max(img.width, img.height));
  const { el, c } = canvas(Math.round(img.width * k), Math.round(img.height * k));
  c.drawImage(img, 0, 0, el.width, el.height);
  img.close();
  return send(await pack(el));
}

/**
 * Fits any picture to the home page's big screen, which is twice as wide as it is tall.
 * A wide picture fills it. A poster stands whole on the right, over a blur of itself.
 * The left side is darkened, because the words go there.
 */
export async function uploadBanner(file: Blob) {
  const W = 1600, H = 800, img = await open(file), { el, c } = canvas(W, H);
  const cover = (src: CanvasImageSource, w: number, h: number) => {
    const k = Math.max(W / w, H / h);
    c.drawImage(src, (W - w * k) / 2, (H - h * k) / 2, w * k, h * k);
  };
  if (img.width / img.height > 1.5) cover(img, img.width, img.height);
  else {
    const small = canvas(24, Math.max(1, Math.round((24 * img.height) / img.width)));
    small.c.drawImage(img, 0, 0, small.el.width, small.el.height);
    cover(small.el, small.el.width, small.el.height);
    c.fillStyle = "rgb(6 33 42 / 0.55)";
    c.fillRect(0, 0, W, H);
  }
  const shade = c.createLinearGradient(0, 0, W * 0.68, 0);
  shade.addColorStop(0, "rgb(6 33 42 / 0.94)");
  shade.addColorStop(0.5, "rgb(6 33 42 / 0.72)");
  shade.addColorStop(1, "rgb(6 33 42 / 0)");
  c.fillStyle = shade;
  c.fillRect(0, 0, W, H);
  if (img.width / img.height <= 1.5) {
    const k = Math.min(780 / img.width, 700 / img.height), w = img.width * k, h = img.height * k;
    c.beginPath();
    if (c.roundRect) c.roundRect(1130 - w / 2, (H - h) / 2, w, h, 18);
    else c.rect(1130 - w / 2, (H - h) / 2, w, h);
    c.clip();
    c.drawImage(img, 1130 - w / 2, (H - h) / 2, w, h);
  }
  img.close();
  return send(await pack(el));
}

/** Runs the work a few at a time and hands results back in the order they were given. */
export async function inTurn<T>(files: File[], work: (f: File) => Promise<T>, done: (r: T) => void, failed: (f: File, err: unknown) => void) {
  const results: ({ ok: T } | { err: unknown } | undefined)[] = files.map(() => undefined);
  let next = 0, shown = 0;
  await Promise.all(Array.from({ length: Math.min(3, files.length) }, async () => {
    while (next < files.length) {
      const i = next++;
      results[i] = await work(files[i]).then((ok) => ({ ok }), (err) => ({ err }));
      for (let r = results[shown]; r; r = results[++shown]) {
        if ("ok" in r) done(r.ok);
        else failed(files[shown], r.err);
      }
    }
  }));
}

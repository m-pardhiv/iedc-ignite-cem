/** Twice as wide as it is high, like the big screen. */
const W = 1024, H = 512;
/** The photo stays whole inside this box. The words go to the left of it. */
const BOX = { x: 482, y: 40, w: 502, h: 432 };

/** The photo at about the size it is shown. It is opened and scaled away from the page, which a big one would hold up otherwise. */
const load = async (src: string) => {
  try {
    const file = await (await fetch(src)).blob();
    return await createImageBitmap(file, { resizeHeight: BOX.h, resizeQuality: "high" });
  } catch {
    return null; // the words still show, on a plain screen
  }
};

async function draw(src: string) {
  const img = src ? await load(src) : null;
  const c = document.createElement("canvas"), g = c.getContext("2d")!;
  c.width = W;
  c.height = H;
  g.fillStyle = "#0B2E39";
  g.fillRect(0, 0, W, H);
  if (img) {
    // The same photo fills the back, shrunk to a few dots and blown up again, which blurs it in every browser.
    const dots = document.createElement("canvas"), d = dots.getContext("2d")!, k = Math.max(16 / img.width, 8 / img.height);
    dots.width = 16;
    dots.height = 8;
    d.imageSmoothingQuality = "high";
    d.drawImage(img, 8 - (img.width * k) / 2, 4 - (img.height * k) / 2, img.width * k, img.height * k);
    g.imageSmoothingQuality = "high";
    g.globalAlpha = 0.34;
    g.drawImage(dots, 0, 0, W, H);
    g.globalAlpha = 1;
  }
  const shade = g.createLinearGradient(0, 0, W, 0);
  shade.addColorStop(0, "rgba(6,33,42,.94)");
  shade.addColorStop(0.45, "rgba(6,33,42,.72)");
  shade.addColorStop(1, "rgba(6,33,42,.25)");
  g.fillStyle = shade;
  g.fillRect(0, 0, W, H);
  if (img) {
    const k = Math.min(BOX.w / img.width, BOX.h / img.height), w = img.width * k, h = img.height * k;
    const x = BOX.x + (BOX.w - w) / 2, y = BOX.y + (BOX.h - h) / 2;
    g.beginPath();
    g.moveTo(x + 18, y);
    g.arcTo(x + w, y, x + w, y + h, 18);
    g.arcTo(x + w, y + h, x, y + h, 18);
    g.arcTo(x, y + h, x, y, 18);
    g.arcTo(x, y, x + w, y, 18);
    g.closePath();
    g.save();
    g.shadowColor = "rgba(2,14,19,.6)";
    g.shadowBlur = 34;
    g.shadowOffsetY = 10;
    g.fill();
    g.restore();
    g.clip();
    g.drawImage(img, x, y, w, h);
  }
  return c;
}

const made = new Map<string, Promise<HTMLCanvasElement>>();

/** An event's photo laid out for the big screen. Drawn once, then kept. */
export const poster = (src: string) => {
  let p = made.get(src);
  if (!p) made.set(src, (p = draw(src)));
  return p;
};

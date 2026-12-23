import { forwardRef, useImperativeHandle, useRef } from "react";

/** Only Chromium can bend a backdrop through an SVG filter. Elsewhere the glass falls back to blur and light. */
export const canRefract = typeof navigator !== "undefined" && /Chrom(e|ium)\//.test(navigator.userAgent);

const R = 48;
/** How far in from the rim the glass is curved, as a share of the radius. */
const BAND = 0.62;

type Maps = { left: string; middle: string; right: string };
let maps: Maps | null = null;

/**
 * Displacement maps for a pill of curved glass: red pushes sideways, green up
 * and down, mid grey leaves the picture alone. The two round ends keep their
 * shape while the middle stretches, so one set fits a pill of any width.
 */
function getMaps(): Maps {
  if (maps) return maps;
  const size = R * 2;
  const paint = (width: number, centre: number) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const image = ctx.createImageData(width, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < width; x++) {
        const dx = Number.isNaN(centre) ? 0 : x + 0.5 - centre;
        const dy = y + 0.5 - R;
        const dist = Math.hypot(dx, dy) || 1;
        const u = Math.min(1, Math.max(0, (dist / R - (1 - BAND)) / BAND));
        const bend = 1 - Math.sqrt(1 - u * u);
        const i = (y * width + x) * 4;
        image.data[i] = Math.round(128 - (dx / dist) * bend * 127);
        image.data[i + 1] = Math.round(128 - (dy / dist) * bend * 127);
        image.data[i + 2] = 128;
        image.data[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    return canvas.toDataURL();
  };
  maps = { left: paint(R, R), middle: paint(4, NaN), right: paint(R, 0) };
  return maps;
}

export type GlassFilterHandle = { set: (width: number, height: number, bend: number) => void };

/** Red bends most and blue least, which leaves the thin rainbow real glass has at its rim. */
const CHANNELS = [
  { name: "r", spread: 1.1, matrix: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" },
  { name: "g", spread: 1, matrix: "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" },
  { name: "b", spread: 0.9, matrix: "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" },
];

const GlassFilter = forwardRef<GlassFilterHandle, { id: string }>(({ id }, ref) => {
  const filter = useRef<SVGFilterElement>(null);

  useImperativeHandle(ref, () => ({
    set(width, height, bend) {
      const el = filter.current;
      if (!el) return;
      const put = (node: Element, values: Record<string, number>) => {
        for (const key in values) node.setAttribute(key, values[key].toFixed(2));
      };
      const cap = Math.min(height, width) / 2;
      const [left, middle, right] = el.querySelectorAll("feImage");
      put(el, { width, height });
      put(left, { x: 0, width: cap, height });
      // Half a pixel of overlap on each side hides the joins.
      put(middle, { x: cap - 0.5, width: Math.max(1, width - cap * 2 + 1), height });
      put(right, { x: width - cap, width: cap, height });
      el.querySelectorAll("feDisplacementMap").forEach((node, i) => put(node, { scale: bend * CHANNELS[i].spread }));
    },
  }), []);

  if (!canRefract) return null;
  const { left, middle, right } = getMaps();

  return (
    <svg className="pointer-events-none absolute h-0 w-0" aria-hidden="true">
      <filter ref={filter} id={id} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x="0" y="0" width="100" height="40" colorInterpolationFilters="sRGB">
        <feImage href={left} x="0" y="0" width="20" height="40" preserveAspectRatio="none" result="left" />
        <feImage href={middle} x="20" y="0" width="60" height="40" preserveAspectRatio="none" result="middle" />
        <feImage href={right} x="80" y="0" width="20" height="40" preserveAspectRatio="none" result="right" />
        <feMerge result="map">
          <feMergeNode in="middle" />
          <feMergeNode in="left" />
          <feMergeNode in="right" />
        </feMerge>
        {CHANNELS.map((c) => [
          <feDisplacementMap key={`${c.name}-bend`} in="SourceGraphic" in2="map" scale="0" xChannelSelector="R" yChannelSelector="G" result={`${c.name}-bent`} />,
          <feColorMatrix key={`${c.name}-only`} in={`${c.name}-bent`} type="matrix" values={c.matrix} result={c.name} />,
        ])}
        <feBlend in="r" in2="g" mode="screen" result="rg" />
        <feBlend in="rg" in2="b" mode="screen" />
      </filter>
    </svg>
  );
});
GlassFilter.displayName = "GlassFilter";

export default GlassFilter;

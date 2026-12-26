import { photoUrl, type SiteEvent, type SitePhoto } from "./eventsData";

const day = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};

/** Splits a date into parts for the big date lettering. */
export const dateParts = (iso: string) => {
  const d = day(iso);
  return {
    day: String(d.getDate()),
    month: d.toLocaleDateString("en-GB", { month: "short" }),
    year: String(d.getFullYear()),
  };
};

/** "4 September 2026" */
export const longDate = (iso: string) => day(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

/** Until its day is over. */
export const isStillUpcoming = (e: { date: string }) => day(e.date).getTime() + 86_400_000 > Date.now();

export interface Photo {
  id: string;
  src: string;
  caption: string;
  group: string;
}

/** Ready to show. A photo without a caption goes by the name of its set. */
export const readyPhotos = (photos: SitePhoto[], group?: string): Photo[] =>
  photos.flatMap((p, i) => {
    const src = photoUrl(p.src), caption = p.caption || group || "IEDC CEM";
    return src ? [{ id: `${i}-${p.src}`, src, caption, group: group ?? caption }] : [];
  });

export const eventPhotos = (e: SiteEvent): Photo[] => readyPhotos(e.photos, e.title);

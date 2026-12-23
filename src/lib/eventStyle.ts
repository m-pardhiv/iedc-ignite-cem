import { pastEventsData, type EventData } from "./eventsData";
import { fest, festDates, festPhotos } from "./festData";

export const eventsNewestFirst: EventData[] = [...pastEventsData].sort(
  (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
);

/** Splits "July 16, 2026" into parts for the big date lettering. */
export const dateParts = (date: string) => {
  const d = new Date(date);
  return {
    day: String(d.getDate()),
    month: d.toLocaleDateString("en-GB", { month: "short" }),
    year: String(d.getFullYear()),
  };
};

/** Flagged as upcoming AND the date has not gone by yet. */
export const isStillUpcoming = (e: EventData) =>
  !!e.isUpcoming && new Date(e.date).getTime() + 86_400_000 > Date.now();

export interface Photo {
  id: string;
  src: string;
  caption: string;
  group: string;
}

// A designed collage. Closes the set rather than opening it.
const isCollage = (src: string) => decodeURIComponent(src).includes("3.18.02 PM");
// Near-identical to the photo before it, so it goes further back in the set.
const isRepeat = (src: string) => decodeURIComponent(src).includes("3.18.54 PM (2)");
const rank = (src: string) => (isCollage(src) ? 2 : isRepeat(src) ? 1 : 0);
// A phone screenshot that sits among the FoundHer photos.
const isScreenshot = (src: string) => decodeURIComponent(src).includes("3.18.58 PM (3)");

export const eventPhotos = (e: EventData): Photo[] =>
  e.galleryImages
    .filter((g) => !isScreenshot(g.img))
    .sort((a, b) => rank(a.img) - rank(b.img))
    .map((g) => ({ id: g.id, src: g.img, caption: g.title ?? e.title, group: e.title }));

export const festGallery: Photo[] = festPhotos.map((src, i) => ({
  id: `fest-${i + 1}`,
  src,
  caption: fest.name,
  group: fest.name,
}));

/** The events that have photos, newest first. The fest leads once it has some. */
export const albums: { title: string; to: string; when: string; photos: Photo[] }[] = [
  { title: fest.name, to: "/fest", when: festDates, photos: festGallery },
  ...eventsNewestFirst.map((e) => ({ title: e.title, to: `/events/${e.slug}#gallery`, when: e.date, photos: eventPhotos(e) })),
].filter((a) => a.photos.length > 0);

/** Picked by eye: one strong moment each, no near-duplicates. Files are named by the time they were sent. */
const PICKS = ["3.18.57 PM", "3.16.51 PM", "IMG_7374", "3.18.55 PM", "3.08.31 PM", "3.18.54 PM (1)", "3.16.52 PM", "eve3"];
const everyPhoto = albums.flatMap((a) => a.photos);
// The built site adds "-hash" after the name, so either that or the extension may follow.
const isNamed = (src: string, name: string) => [".", "-"].some((end) => decodeURIComponent(src).includes(name + end));
export const highlights: Photo[] = [
  ...festGallery.slice(0, 4),
  ...PICKS.flatMap((name) => everyPhoto.find((p) => isNamed(p.src, name)) ?? []),
];

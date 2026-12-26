import { SUPABASE_URL } from "./supabaseConfig";
import builtIn from "./builtInEvents.json";

/**
 * Events are added and changed on the admin page, not here.
 * builtInEvents.json is only what the site falls back on if the database can't be reached.
 */

export interface SitePhoto { src: string; caption?: string }

export interface SiteEvent {
  slug: string;
  title: string;
  /** "2026-09-04" */
  date: string;
  /** Shown as is, e.g. "10:00 AM - 12:00 PM". */
  time: string;
  category: string;
  guest: string;
  description: string;
  highlights: string[];
  /** The event's own website, if it has one. */
  link: string;
  banner: string;
  photos: SitePhoto[];
}

export const builtInEvents: SiteEvent[] = builtIn.events;
export const builtInHomeGallery: SitePhoto[] = builtIn.homeGallery;

/* ── Pictures ────────────────────────────────────────────────
   "up:name.webp" was uploaded on the admin page and sits in the database's storage.
   "site:folder/name.jpg" ships with the site: */

const named = (files: Record<string, unknown>, folder: string) =>
  Object.entries(files).map(([path, url]) => [`site:${folder}/${path.split("/").pop()}`, url as string]);

const shipped: Record<string, string> = Object.fromEntries([
  ...named(import.meta.glob("../../images/leaders in the making/*.{jpeg,jpg,png,webp}", { eager: true, import: "default" }), "leaders"),
  ...named(import.meta.glob("../../images/foundher/*.{jpeg,jpg,png,webp}", { eager: true, import: "default" }), "foundher"),
  ...named(import.meta.glob([
    "../assets/images/{iedc-fest,eve3,IMG_7368,IMG_7370,IMG_7374}.webp",
    "../assets/images/{women,leaders-main}.jpeg",
    "../assets/images/{sih.jpg,iedc-summit-2026.png}",
  ], { eager: true, import: "default" }), "events"),
]);

export const BUCKET = "site-photos";

/** The address to show a picture from, or "" if there is no such picture. */
export const photoUrl = (src: string): string =>
  src.startsWith("up:") ? `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${src.slice(3)}` : shipped[src] ?? "";

import { useSyncExternalStore } from "react";
import { eventPhotos, longDate, readyPhotos, type Photo } from "./eventStyle";
import { builtInEvents, builtInHomeGallery, type SiteEvent, type SitePhoto } from "./eventsData";
import { fest, festDates, festMonthYear, getFestStatus } from "./festData";
import { SUPABASE_KEY, SUPABASE_URL } from "./supabaseConfig";

/** What the big screen on the home page shows. The picture is always twice as wide as it is tall. */
export interface HomeBanner {
  image: string;
  label: string;
  title: string;
  /** A second line under the title, in the flame colour. */
  accent: string;
  when: string;
  where: string;
  button: string;
  /** A page of this site ("/events/foundher") or a full web address. */
  link: string;
}

/** What the admin has set, exactly as the database hands it over. */
export interface Content {
  events: SiteEvent[];
  pieces: { home_banner?: HomeBanner; home_gallery?: SitePhoto[]; fest_gallery?: SitePhoto[] };
}

export interface Album { title: string; to: string; when: string; photos: Photo[] }

/** The fest, until the admin puts something else on the screen. */
export const festBanner = (): HomeBanner => {
  const year = festMonthYear.split(" ")[1];
  return {
    image: "site:events/iedc-fest.webp",
    label: getFestStatus().phase === "during" ? "On right now" : "Featured Event",
    title: fest.name, accent: year, when: `${festDates} ${year}`, where: fest.venue,
    button: "Know More", link: "/fest",
  };
};

function arrange({ events: all, pieces }: Content, settled: boolean) {
  const events = [...all].sort((a, b) => b.date.localeCompare(a.date));
  const festPhotos = readyPhotos(pieces.fest_gallery ?? [], fest.name);
  /** The events that have photos, newest first. The fest leads once it has some. */
  const albums: Album[] = [
    { title: fest.name, to: "/fest#gallery", when: festDates, photos: festPhotos },
    ...events.map((e) => ({ title: e.title, to: `/events/${e.slug}#gallery`, when: longDate(e.date), photos: eventPhotos(e) })),
  ].filter((a) => a.photos.length > 0);
  const picked = readyPhotos(pieces.home_gallery ?? []);
  return {
    events, albums, festPhotos,
    banner: pieces.home_banner ?? festBanner(),
    /** The home page's gallery. If nobody has picked any, two from each of the latest events. */
    highlights: picked.length ? picked : albums.slice(0, 4).flatMap((a) => a.photos.slice(0, 2)),
    /** False until the database has answered, or has been given up on. */
    settled,
  };
}

/* ── Loading. Starts with what this browser saw last time, or what ships with the site. ── */

const KEPT = "iedc-site-content";
const isContent = (c: unknown): c is Content =>
  !!c && Array.isArray((c as Content).events) && typeof (c as Content).pieces === "object" && (c as Content).pieces !== null;

let text = "";
const start = (): Content => {
  try {
    const kept = localStorage.getItem(KEPT) ?? "", c: unknown = JSON.parse(kept || "null");
    if (isContent(c)) { text = kept; return c; }
  } catch { /* storage is off, or holds something else */ }
  return { events: builtInEvents, pieces: { home_gallery: builtInHomeGallery } };
};

let content = start();
let view = arrange(content, false);
const listeners = new Set<() => void>();

export async function loadSite() {
  const giveUp = new AbortController(), timer = window.setTimeout(() => giveUp.abort(), 8000);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/site_content`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY },
      body: "{}",
      signal: giveUp.signal,
    });
    if (!res.ok) throw new Error(`${res.status}`);
    const fresh = await res.text(), c: unknown = JSON.parse(fresh);
    if (!isContent(c)) throw new Error("unexpected answer");
    if (fresh !== text) {
      text = fresh;
      content = c;
      try { localStorage.setItem(KEPT, fresh); } catch { /* fine without */ }
    } else if (view.settled) return;
    view = arrange(content, true);
  } catch {
    if (!view.settled) view = { ...view, settled: true };
  } finally {
    window.clearTimeout(timer);
  }
  listeners.forEach((f) => f());
}
void loadSite();

const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

/** Everything the admin can change, always the latest. */
export const useSite = () => useSyncExternalStore(subscribe, () => view);

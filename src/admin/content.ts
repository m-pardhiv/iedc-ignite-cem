import { BUCKET, type SiteEvent, type SitePhoto } from "@/lib/eventsData";
import { loadSite, type Content } from "@/lib/siteContent";
import { ask, supabase } from "./client";
import { drafts } from "./useDraft";

/** An event as the admin sees it. A new one has no id yet. */
export interface DeskEvent extends SiteEvent { id?: string; hidden: boolean }
export const blankEvent: DeskEvent = {
  slug: "", title: "", date: "", time: "", category: "", guest: "", description: "", highlights: [], link: "", banner: "", photos: [], hidden: false,
};

export interface Desk { events: DeskEvent[]; pieces: Content["pieces"] }

const COLUMNS = "id,slug,title,date,time,category,guest,description,highlights,link,banner,photos,hidden";

export async function loadDesk(): Promise<Desk> {
  const [events, pieces] = await Promise.all([
    ask<DeskEvent[]>(supabase.from("site_events").select(COLUMNS).order("date", { ascending: false })),
    ask<{ name: string; value: unknown }[]>(supabase.from("site_pieces").select("name,value")),
  ]);
  return { events, pieces: Object.fromEntries(pieces.map((p) => [p.name, p.value])) };
}

const slugify = (title: string) =>
  title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9\s-]/g, "").trim().replace(/[\s-]+/g, "-").replace(/^-|-$/g, "").slice(0, 70).replace(/-$/, "");

/** The event's page address. Made from the title once, then kept, so shared links go on working. */
const freshSlug = (e: DeskEvent, taken: string[]) => {
  const base = slugify(e.title) || `event-${e.date}`;
  let slug = base;
  for (let i = 2; taken.includes(slug); i++) slug = `${base}-${i}`;
  return slug;
};

export async function saveEvent({ id, ...e }: DeskEvent, taken: string[]) {
  if (id) {
    const changed = await ask<unknown[]>(supabase.from("site_events").update(e).eq("id", id).select("id"));
    if (!changed.length) throw new Error("not_allowed");
  } else {
    await ask(supabase.from("site_events").insert({ ...e, slug: freshSlug({ ...e }, taken) }));
  }
  await afterChange();
}

export async function deleteEvent(id: string) {
  await ask(supabase.from("site_events").delete().eq("id", id));
  await afterChange();
}

/** Saves the home banner or a gallery. With no value, the site goes back to its own. */
export async function savePiece(name: keyof Content["pieces"], value: object | SitePhoto[] | null) {
  await ask(value ? supabase.from("site_pieces").upsert({ name, value }) : supabase.from("site_pieces").delete().eq("name", name));
  await afterChange();
}

async function afterChange() {
  await loadSite();
  void sweep().catch(() => undefined);
}

/** Clears out uploaded pictures that nothing uses any more, once they are a day old. */
async function sweep() {
  const desk = await loadDesk(), used = JSON.stringify(desk) + drafts();
  const files = await ask<{ name: string; created_at: string }[]>(supabase.storage.from(BUCKET).list("", { limit: 1000, sortBy: { column: "created_at", order: "asc" } }));
  const old = files.filter((f) => f.created_at && Date.now() - Date.parse(f.created_at) > 86_400_000 && !used.includes(f.name)).map((f) => f.name);
  if (old.length) await supabase.storage.from(BUCKET).remove(old);
}

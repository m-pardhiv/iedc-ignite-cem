import { useEffect, useSyncExternalStore } from "react";
import type { FestSlug } from "./festData";
import { SUPABASE_KEY, SUPABASE_URL } from "./supabaseConfig";

/** The Google Form behind each event's Register button. Set on the admin page, kept by supabase/fest_links.sql. */
export type FormLinks = Partial<Record<FestSlug, string>>;

/** A link students can open: a short forms.gle one, or a long one ending in /viewform. The database checks the same. */
const FORM = /^https:\/\/(forms\.gle\/[\w-]+|docs\.google\.com\/(a\/[A-Za-z0-9.-]+\/)?forms\/(u\/\d+\/)?d\/(e\/)?[\w-]+\/viewform)([?#][^\s"<>]*)?$/;
export const isFormLink = (url: string) => FORM.test(url);

/** Tidies what was pasted. Answers with the link, or with what is wrong with it. */
export function readLink(pasted: string): { url: string } | { problem: string } {
  const text = pasted.trim();
  if (!text) return { url: "" };
  const url = text.replace(/^(https?:\/\/)?/i, "https://");
  if (isFormLink(url)) return { url };
  if (/^https:\/\/docs\.google\.com\/.*forms\//i.test(url))
    return { problem: "Students can't open this one, it's the editing link. In Google Forms, copy the link meant for people filling it in." };
  return { problem: "This isn't a Google Forms link. It should start with forms.gle or docs.google.com/forms." };
}

let store: { links: FormLinks; state: "loading" | "ready" | "failed" } = { links: {}, state: "loading" };
const listeners = new Set<() => void>();
const set = (next: typeof store) => { store = next; listeners.forEach((f) => f()); };
let asked = false;

export async function loadLinks() {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/fest_links`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY },
      body: "{}",
    });
    if (!res.ok) throw new Error(`${res.status}`);
    const all = Object.entries((await res.json()) as Record<string, string>);
    set({ links: Object.fromEntries(all.filter(([, url]) => isFormLink(url))), state: "ready" });
  } catch {
    asked = false; // the next page to need them tries again
    set({ ...store, state: store.state === "ready" ? "ready" : "failed" });
  }
}

export function useFormLinks() {
  useEffect(() => {
    if (asked) return;
    asked = true;
    void loadLinks();
  }, []);
  return useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, () => store);
}

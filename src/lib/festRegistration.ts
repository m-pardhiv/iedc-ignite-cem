import { useEffect, useSyncExternalStore } from "react";
import { festEvents, type FestEvent } from "./festData";
import { SUPABASE_KEY, SUPABASE_URL } from "./supabaseConfig";

/** Talks to the database functions in supabase/fest_registration.sql. */
export const registrationReady = !!SUPABASE_URL && !!SUPABASE_KEY;

export type QuestionType = "one" | "many" | "list" | "short" | "long" | "number" | "date" | "drive";
export interface Question {
  id: string;
  type: QuestionType;
  label: string;
  help: string;
  required: boolean;
  /** For the three choosing types. */
  options?: string[];
  /** For `drive`: the coordinator's own folder, or a Google Form. */
  link?: string;
}
/** An event's registration form, as its coordinators have set it. */
export interface EventForm {
  open: boolean;
  fee: number;
  mates_min: number;
  mates_max: number;
  capacity: number | null;
  when_full: "close" | "waitlist";
  cash_ok: boolean;
  intro: string;
  questions: Question[];
  version: number;
  /** Places left. Null when there is no limit. */
  left: number | null;
}
export interface FestForms {
  upi_id: string;
  drive_key: string;
  events: Record<string, EventForm>;
}
export type Answer = string | string[];
export type Answers = Record<string, Answer>;

export interface Mate { name: string; register_no: string }
export interface Entry { event: string; team_name: string; mates: Mate[]; answers: Answers; cash: boolean }
export type Application = { utr: string; entries: Entry[]; register_no: string } & (
  | { name: string; year: string; branch: string; phone: string; email: string }
  | { pass_id: string }
);
export interface Pass {
  pass_id: string;
  name: string;
  entries: { event: string; status: "confirmed" | "waitlist" }[];
  fee_total: number;
  /** The part of the fee that is not being paid in cash. */
  online: number;
  paid: boolean;
}

async function call<T>(name: string, body: unknown): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.message ?? "unknown");
  return data as T;
}

/** For errors where the answer got lost on the way, so nobody knows yet whether it was saved. */
export const UNSURE = "unsure";
/**
 * `request` marks this exact submission. Sending it again with the same mark
 * returns the first answer instead of registering twice.
 */
export async function register(application: Application, request: string): Promise<Pass> {
  for (let again = 0; ; again++) {
    try {
      return await call<Pass>("register_fest", { payload: { ...application, request } });
    } catch (err) {
      const refused = err instanceof Error && !(err instanceof TypeError) && err.message !== "unknown";
      if (refused) throw err;
      if (again) throw new Error(UNSURE);
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
}
export const newRequest = () => {
  const h = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
};

/* ── The live forms, shared by every page that shows them ──── */

const starting = (e: FestEvent): EventForm => {
  const x = e.entry!;
  return {
    open: !x.closed, fee: x.fee, mates_min: x.mates.min, mates_max: x.mates.max, capacity: x.limit ?? null,
    when_full: x.whenFull ?? "close", cash_ok: !!x.cash, intro: "", questions: [], version: 0, left: null,
  };
};
const defaults: Record<string, EventForm> = Object.fromEntries(festEvents.filter((e) => e.entry).map((e) => [e.slug, starting(e)]));

let store: FestForms & { loaded: boolean } = { upi_id: "", drive_key: "", events: defaults, loaded: false };
const listeners = new Set<() => void>();
let asked = false;

export async function loadForms(): Promise<FestForms | undefined> {
  if (!registrationReady) return undefined;
  const live = await call<FestForms>("fest_forms", {});
  store = { ...live, events: { ...defaults, ...live.events }, loaded: true };
  listeners.forEach((f) => f());
  return store;
}

/** The live forms. Until they arrive, or if they can't be reached, the starting values from festData. */
export function useFestForms() {
  useEffect(() => {
    if (asked) return;
    asked = true;
    loadForms().catch(() => { asked = false; }); // the server checks everything again on submit
  }, []);
  return useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, () => store);
}

/** Fee, team and places in words. The hand-written text stays for as long as the setting behind it is unchanged. */
export const inWords = (e: FestEvent, form: EventForm) => {
  const was = starting(e), people = form.mates_max + 1, least = form.mates_min + 1, team = people > 1;
  return {
    team: form.mates_min === was.mates_min && form.mates_max === was.mates_max ? e.team
      : !team ? "Individual" : least === people ? `${people} members` : least === 1 ? `Up to ${people} members` : `${least} to ${people} members`,
    fee: form.fee === was.fee ? e.fee : form.fee ? `₹${form.fee} per ${team ? "team" : "person"}` : "Free",
    places: form.capacity === was.capacity && form.when_full === was.when_full ? e.places
      : form.capacity === null ? "Open" : `${form.capacity} ${team ? "teams" : "people"}${form.when_full === "waitlist" ? ", then a waitlist" : ""}`,
  };
};

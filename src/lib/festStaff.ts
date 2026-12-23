import { supabase } from "@/Intergrations/supabase/client";
import type { EventForm } from "./festRegistration";

/** The signed-in side of supabase/fest_registration.sql. The database checks who may do what. */

export interface Me { email: string; admin: boolean; must_change: boolean; events: string[] }
export interface Person { user_id: string; email: string; admin: boolean; waiting: boolean; events: string[] }
export type FeeStatus = "none" | "pending" | "utr_entered" | "verified";
interface Student { pass_id: string; name: string; register_no: string; year: number; branch: string; phone: string; email: string; at: string }
export interface Response extends Student {
  id: string;
  status: "confirmed" | "waitlist";
  team_name: string | null;
  mates: { name: string; register_no: string }[];
  answers: { id: string; label: string; type: string; value: string | string[] }[];
  fee: number;
  cash: boolean;
  utr: string | null;
  fee_status: FeeStatus;
}
export interface Registered extends Student {
  events: { event: string; status: "confirmed" | "waitlist"; fee: number; fee_status: FeeStatus }[];
}

export interface Removed { id: number; at: string; by: string | null; event: string; name: string; register_no: string }

// The generated types don't know these functions.
const db = supabase as unknown as { rpc: (name: string, args?: object) => PromiseLike<{ data: unknown; error: { message: string } | null }> };
async function ask<T>(name: string, args?: object): Promise<T> {
  const { data, error } = await db.rpc(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}

export const staff = {
  me: () => ask<Me | null>("fest_me"),
  passwordSet: () => ask<void>("fest_password_set"),
  saveForm: (ev: string, form: EventForm) => ask<number>("fest_save_form", { ev, form, base: form.version }),
  responses: (ev: string) => ask<Response[]>("fest_responses", { ev }),
  updateEntry: (entry: string, change: { status: string } | { paid: boolean }) => ask<void>("fest_update_entry", { entry, change }),
  removeEntry: (entry: string) => ask<void>("fest_remove_entry", { entry }),
  everyone: () => ask<Registered[]>("fest_everyone"),
  removed: () => ask<Removed[]>("fest_removed"),
  restore: (which: number) => ask<void>("fest_restore", { which }),
  saveSettings: (upi: string, key: string) => ask<void>("fest_save_settings", { upi, key }),
  people: () => ask<Person[]>("fest_staff_list"),
  addPerson: (mail: string, evs: string[], make_admin: boolean) => ask<{ email: string; password: string | null }>("fest_staff_add", { mail, evs, make_admin }),
  resetPerson: (who: string) => ask<string>("fest_staff_reset", { who }),
  removePerson: (who: string) => ask<void>("fest_staff_remove", { who }),
};

export const sayError = (err: unknown) => {
  const m = err instanceof Error ? err.message : "";
  if (/not_allowed|permission denied|JWT/i.test(m)) return "Your access has changed or you've been signed out. Reload the page and sign in again.";
  if (/^invalid|bad_/.test(m)) return "Something here isn't valid. Check the fields and try again.";
  if (m === "self") return "You can't do that to your own login. Ask another main admin.";
  return "That didn't go through. Check your connection and try again.";
};

/** Downloads rows as a spreadsheet file. */
export function downloadCsv(name: string, rows: (string | number)[][]) {
  const cell = (v: string | number) => {
    let s = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // a spreadsheet would run these as formulas
    return `"${s.replace(/"/g, '""')}"`;
  };
  const url = URL.createObjectURL(new Blob(["\ufeff", rows.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `${name}.csv` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

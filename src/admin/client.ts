import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabaseConfig";

/** Signed-in access, for the admin page only. Visitors never download this. */
export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

type Answer = { data: unknown; error: { message: string; code?: string } | null };

/** Waits for the database and hands back what it said, or throws. */
export async function ask<T>(question: PromiseLike<Answer>): Promise<T> {
  const { data, error } = await question;
  if (error) throw Object.assign(new Error(error.message), { code: error.code });
  return data as T;
}

export const sayError = (err: unknown) =>
  /not_allowed|permission denied|row-level security|JWT|Unauthorized/i.test(err instanceof Error ? err.message : "")
    ? "You've been signed out, or your access has changed. Reload the page and sign in again."
    : "That didn't go through. Check your connection and try again.";

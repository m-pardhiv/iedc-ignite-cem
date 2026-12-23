import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, LogOut } from "lucide-react";
import { supabase } from "@/Intergrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { festEvents, type FestEvent } from "@/lib/festData";
import { loadLinks, readLink, useFormLinks } from "@/lib/festLinks";

interface Me { email: string; must_change: boolean }

// The generated types don't know these functions. The database checks who may call them.
const db = supabase as unknown as { rpc: (name: string, args?: object) => PromiseLike<{ data: unknown; error: { message: string } | null }> };
async function ask<T>(name: string, args?: object): Promise<T> {
  const { data, error } = await db.rpc(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}
const sayError = (err: unknown) =>
  /not_allowed|permission denied|JWT/i.test(err instanceof Error ? err.message : "")
    ? "You've been signed out, or your access has changed. Reload the page and sign in again."
    : "That didn't go through. Check your connection and try again.";

const Card = ({ title, children }: { title: string; children: ReactNode }) => (
  <main className="grid min-h-screen place-items-center bg-mist px-5 py-16 text-ink">
    <div className="w-full max-w-[420px] rounded-[14px] bg-white p-6 sm:p-8">
      <h1 className="text-2xl">{title}</h1>
      {children}
      <Link to="/" className="mt-5 inline-flex min-h-[44px] items-center text-[0.9375rem] font-semibold underline underline-offset-4">Back to the site</Link>
    </div>
  </main>
);

const SignIn = () => {
  const [email, setEmail] = useState(""), [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) setError(/invalid/i.test(error.message) ? "That email and password don't match." : /rate|many/i.test(error.message) ? "Too many tries. Wait a minute, then try again." : "We couldn't sign you in. Check your connection and try again.");
    setBusy(false);
  };
  return (
    <Card title="Admin sign-in">
      <form onSubmit={submit} className="mt-5 space-y-4">
        <label className="block"><span className="mb-1.5 block text-sm font-semibold">Email</span><input className="input" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="block"><span className="mb-1.5 block text-sm font-semibold">Password</span><input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {error && <p role="alert" className="font-semibold text-[#A81E16]">{error}</p>}
        <button className="btn btn-flame w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
      <p className="mt-4 text-sm leading-relaxed text-steel">Forgot your password? Ask whoever looks after the website for a new one.</p>
    </Card>
  );
};

const NewPassword = ({ onDone }: { onDone: () => void }) => {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setError(/different/i.test(error.message) ? "Choose a password that isn't the temporary one." : /weak|characters/i.test(error.message) ? "That password is too easy to guess. Try a longer one." : "That didn't save. Sign out, sign in again and retry.");
      return setBusy(false);
    }
    try { await ask("fest_password_set"); onDone(); } catch (err) { setError(sayError(err)); setBusy(false); }
  };
  return (
    <Card title="Choose your password">
      <p className="mt-2 text-[0.9375rem] leading-relaxed text-steel">This replaces the temporary one you were sent.</p>
      <form onSubmit={submit} className="mt-5 space-y-4">
        <label className="block"><span className="mb-1.5 block text-sm font-semibold">New password</span><input className="input" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} /><span className="mt-1.5 block text-sm text-steel">At least 8 characters</span></label>
        {error && <p role="alert" className="font-semibold text-[#A81E16]">{error}</p>}
        <button className="btn btn-flame w-full" disabled={busy}>{busy ? "Saving…" : "Save password"}</button>
      </form>
    </Card>
  );
};

/** One event and the form its Register button opens. */
const LinkRow = ({ event, saved }: { event: FestEvent; saved: string }) => {
  const [text, setText] = useState(saved);
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [done, setDone] = useState(false);
  const changed = text.trim() !== saved, id = `link-${event.slug}`;
  const save = async (value: string) => {
    const read = readLink(value);
    if ("problem" in read) return setError(read.problem);
    setBusy(true);
    setError("");
    try {
      await ask("fest_save_link", { ev: event.slug, link: read.url });
      setText(read.url);
      await loadLinks();
      setDone(true);
    } catch (err) { setError(sayError(err)); }
    setBusy(false);
  };
  return (
    <li className="rounded-[14px] bg-white p-5 sm:p-6">
      <form onSubmit={(e) => { e.preventDefault(); void save(text); }}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <label htmlFor={id} className="display text-lg">{event.title}</label>
          <span className={`text-sm font-semibold ${saved ? "text-[#17683F]" : "text-steel"}`}>{saved ? "Register button is showing" : "No Register button yet"}</span>
        </div>
        <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
          <input
            id={id} className="input" type="text" inputMode="url" autoComplete="off" spellCheck={false} placeholder="https://forms.gle/…"
            value={text} aria-invalid={!!error} aria-describedby={`${id}-note`}
            onChange={(e) => { setText(e.target.value); setError(""); setDone(false); }}
          />
          <button className="btn btn-flame shrink-0 disabled:bg-ink/10 disabled:text-ink/60" disabled={busy || !changed}>{busy ? "Saving…" : "Save"}</button>
        </div>
        <p id={`${id}-note`} role={error ? "alert" : "status"} className={`text-sm ${error ? "mt-2 font-semibold text-[#A81E16]" : done && !changed ? "mt-2 text-steel" : ""}`}>
          {error || (done && !changed ? (saved ? "Saved. It's on the site now." : "Removed from the site.") : "")}
        </p>
      </form>
      {saved && (
        <div className="mt-1 flex gap-5 text-[0.9375rem] font-semibold">
          <a href={saved} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center gap-1 underline underline-offset-4">Open the form <ArrowUpRight size={15} aria-hidden="true" /></a>
          <button className="min-h-[44px] underline underline-offset-4" disabled={busy} onClick={() => window.confirm(`Remove the Register button for ${event.title}?`) && void save("")}>Remove link</button>
        </div>
      )}
    </li>
  );
};

/** Where the admin puts each event's Google Form. */
const Manage = () => {
  const { user, loading, signOut } = useAuth();
  const [me, setMe] = useState<Me | null | undefined>();
  const [error, setError] = useState("");
  const { links, state } = useFormLinks();

  const uid = user?.id;
  const loadMe = useCallback(() => ask<Me | null>("fest_me").then((m) => { setMe(m); setError(""); }, (e) => setError(sayError(e))), []);
  useEffect(() => {
    setMe(undefined);
    if (uid) void loadMe();
  }, [uid, loadMe]);
  useEffect(() => {
    const before = document.title;
    document.title = "Registration links, IGNITE Fest";
    const robots = Object.assign(document.createElement("meta"), { name: "robots", content: "noindex, nofollow" });
    document.head.append(robots);
    return () => { document.title = before; robots.remove(); };
  }, []);

  if (loading) return <div className="min-h-screen bg-mist" />;
  if (!user) return <SignIn />;
  if (error) return <Card title="Something went wrong"><p className="mt-3 leading-relaxed">{error}</p><button className="btn btn-ink mt-4" onClick={() => { void loadMe(); }}>Try again</button><button className="btn mt-4" onClick={signOut}>Sign out</button></Card>;
  if (me === undefined) return <div className="grid min-h-screen place-items-center bg-mist text-steel" role="status">Loading…</div>;
  if (!me) return <Card title="No access"><p className="mt-3 leading-relaxed">{user.email} can't change the registration links.</p><button className="btn btn-ink mt-4" onClick={signOut}>Sign out</button></Card>;
  if (me.must_change) return <NewPassword onDone={loadMe} />;

  return (
    <div className="min-h-screen bg-mist text-ink">
      <header className="border-b border-ink/15 bg-paper">
        <div className="mx-auto flex min-h-[68px] max-w-[760px] flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-2">
          <Link to="/fest" className="display text-lg">IGNITE Fest</Link>
          <div className="flex min-w-0 items-center gap-3 text-sm"><span className="min-w-0 truncate text-steel">{me.email}</span><button className="btn btn-line-dark !px-4 !text-sm" onClick={signOut}><LogOut size={15} /> Sign out</button></div>
        </div>
      </header>
      <main className="mx-auto max-w-[760px] px-5 pb-20 pt-9">
        <h1 className="text-[clamp(1.6rem,3vw,2.1rem)] leading-tight">Registration links</h1>
        <p className="mt-2 max-w-[60ch] leading-relaxed text-steel">Paste each event's Google Form. Its Register button on the fest page opens that form. An event without a link says registration opens soon.</p>
        {state === "ready" ? (
          <ul className="mt-7 space-y-3.5">{festEvents.map((e) => <LinkRow key={e.slug} event={e} saved={links[e.slug] ?? ""} />)}</ul>
        ) : (
          <p role="status" className="mt-8 text-steel">{state === "loading" ? "Loading the links…" : <>The links didn't load. <button className="ml-1 min-h-[44px] font-semibold underline underline-offset-4" onClick={() => void loadLinks()}>Try again</button></>}</p>
        )}
      </main>
    </div>
  );
};

export default Manage;

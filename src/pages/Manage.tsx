import { useCallback, useEffect, useLayoutEffect, useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { Link, useSearchParams } from "react-router-dom";
import { LogOut } from "lucide-react";
import BannerDesk from "@/admin/BannerDesk";
import { ask, sayError, supabase } from "@/admin/client";
import { blankEvent, loadDesk, type Desk } from "@/admin/content";
import EventForm from "@/admin/EventForm";
import EventsDesk from "@/admin/EventsDesk";
import GalleriesDesk from "@/admin/GalleriesDesk";
import LinksDesk from "@/admin/LinksDesk";
import { Card } from "@/admin/ui";
import { scrollToTarget } from "@/lib/scroll";
import "@/admin/desk.css";

interface Me { email: string; must_change: boolean }

/** Undefined until the browser has checked whether someone is signed in. */
const useUser = () => {
  const [user, setUser] = useState<User | null>();
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  return user;
};
const signOut = () => { void supabase.auth.signOut({ scope: "local" }); };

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
    try { await ask(supabase.rpc("fest_password_set")); onDone(); } catch (err) { setError(sayError(err)); setBusy(false); }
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

const TABS = [["events", "Events"], ["banner", "Home banner"], ["galleries", "Galleries"], ["links", "Registration links"]] as const;

/** The pages behind the sign-in. Which one is open sits in the address, so Back and reload do what you'd expect. */
const Desks = ({ email }: { email: string }) => {
  const [params, setParams] = useSearchParams();
  const tab = TABS.find(([id]) => id === params.get("tab"))?.[0] ?? "events", open = tab === "events" ? params.get("event") : null;
  const [desk, setDesk] = useState<Desk>(), [error, setError] = useState(""), [note, setNote] = useState("");

  const load = useCallback(() => loadDesk().then((d) => { setDesk(d); setError(""); }, (e) => setError(sayError(e))), []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { scrollToTarget(0, true); }, [tab, open]);

  const go = (next: Record<string, string>) => { setNote(""); setParams(next); };
  const event = open === "new" ? blankEvent : desk?.events.find((e) => e.id === open);

  return (
    <div className="min-h-screen bg-mist text-ink">
      <header className="border-b border-ink/15 bg-paper">
        <div className="mx-auto flex min-h-[64px] max-w-[980px] items-center justify-between gap-6 px-5 py-2">
          <Link to="/" className="display shrink-0 text-lg">IEDC CEM</Link>
          <div className="flex min-w-0 items-center gap-3 text-sm"><span className="hidden min-w-0 truncate text-steel sm:block">{email}</span><button className="btn btn-line-dark !px-4 !text-sm" onClick={signOut}><LogOut size={15} aria-hidden="true" /> Sign out</button></div>
        </div>
        <nav className="mx-auto flex max-w-[980px] gap-1 overflow-x-auto px-3" aria-label="Admin pages">
          {TABS.map(([id, name]) => (
            <button key={id} onClick={() => go(id === "events" ? {} : { tab: id })} aria-current={tab === id ? "page" : undefined} className={`min-h-[46px] shrink-0 border-b-[3px] px-3 text-[0.9375rem] font-semibold transition-colors ${tab === id ? "border-flame" : "border-transparent text-steel hover:text-ink"}`}>{name}</button>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-[980px] px-5 pb-20 pt-8">
        {error ? (
          <p role="alert">{error} <button className="ml-1 min-h-[44px] font-semibold underline underline-offset-4" onClick={() => void load()}>Try again</button></p>
        ) : tab === "links" ? <LinksDesk /> : !desk ? <p role="status" className="text-steel">Loading…</p>
          : tab === "banner" ? <BannerDesk desk={desk} onSaved={load} />
          : tab === "galleries" ? <GalleriesDesk desk={desk} onSaved={load} />
          : event ? <EventForm key={open} saved={event} desk={desk} onDone={async (done) => { if (done) await load(); go({}); setNote(done ?? ""); }} />
          : (
            <>
              {note && <p role="status" className="mb-5 rounded-[12px] bg-[#CFE8D9] px-4 py-3 font-semibold text-[#0F4A2C]">{note}</p>}
              <EventsDesk desk={desk} onOpen={(id) => go({ event: id })} />
            </>
          )}
      </main>
    </div>
  );
};

/** The admin page: events, the home banner, galleries and registration links. */
const Manage = () => {
  // The panel has its own typeface, see desk.css.
  useLayoutEffect(() => { document.documentElement.dataset.desk = ""; return () => { delete document.documentElement.dataset.desk; }; }, []);
  const user = useUser(), uid = user?.id;
  const [me, setMe] = useState<Me | null | undefined>();
  const [error, setError] = useState("");

  const loadMe = useCallback(() => ask<Me | null>(supabase.rpc("fest_me")).then((m) => { setMe(m); setError(""); }, (e) => setError(sayError(e))), []);
  useEffect(() => {
    setMe(undefined);
    if (uid) void loadMe();
  }, [uid, loadMe]);
  useEffect(() => {
    const before = document.title;
    document.title = "Admin, IEDC CEM";
    const robots = Object.assign(document.createElement("meta"), { name: "robots", content: "noindex, nofollow" });
    document.head.append(robots);
    return () => { document.title = before; robots.remove(); };
  }, []);

  if (user === undefined) return <div className="min-h-screen bg-mist" />;
  if (!user) return <SignIn />;
  if (error) return <Card title="Something went wrong"><p className="mt-3 leading-relaxed">{error}</p><button className="btn btn-ink mt-4" onClick={() => void loadMe()}>Try again</button><button className="btn mt-4" onClick={signOut}>Sign out</button></Card>;
  if (me === undefined) return <div className="grid min-h-screen place-items-center bg-mist text-steel" role="status">Loading…</div>;
  if (!me) return <Card title="No access"><p className="mt-3 leading-relaxed">{user.email} can't change the site.</p><button className="btn btn-ink mt-4" onClick={signOut}>Sign out</button></Card>;
  if (me.must_change) return <NewPassword onDone={() => void loadMe()} />;
  return <Desks email={me.email} />;
};

export default Manage;

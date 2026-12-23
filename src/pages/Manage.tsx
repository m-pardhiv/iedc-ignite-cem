import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { LogOut } from "lucide-react";
import { supabase } from "@/Intergrations/supabase/client";
import FormEditor from "@/components/manage/FormEditor";
import Responses from "@/components/manage/Responses";
import { Everyone, People, Settings } from "@/components/manage/Admin";
import { useAuth } from "@/contexts/AuthContext";
import { festEvent, festEvents } from "@/lib/festData";
import { loadForms, registrationReady, useFestForms } from "@/lib/festRegistration";
import { sayError, staff, type Me } from "@/lib/festStaff";

const ADMIN_TABS = [["people", "People"], ["everyone", "All registrations"], ["settings", "Settings"]] as const;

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
    <Card title="Coordinator sign-in">
      <form onSubmit={submit} className="mt-5 space-y-4">
        <label className="block"><span className="mb-1.5 block text-sm font-semibold">Email</span><input className="input" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="block"><span className="mb-1.5 block text-sm font-semibold">Password</span><input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {error && <p role="alert" className="font-semibold text-[#A81E16]">{error}</p>}
        <button className="btn btn-flame w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
      <p className="mt-4 text-sm leading-relaxed text-steel">Forgot your password? Ask a main admin for a new one.</p>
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
    try { await staff.passwordSet(); onDone(); } catch (err) { setError(sayError(err)); setBusy(false); }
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

/** Where coordinators edit their event's registration form and see who has registered. */
const Manage = () => {
  const { user, loading, signOut } = useAuth();
  const [me, setMe] = useState<Me | null | undefined>();
  const [error, setError] = useState("");
  const { events: forms, upi_id, drive_key, loaded } = useFestForms();
  const [params, setParams] = useSearchParams();
  const dirty = useRef(false);
  const onDirty = useCallback((d: boolean) => { dirty.current = d; }, []);

  const uid = user?.id;
  const loadMe = useCallback(() => staff.me().then((m) => { setMe(m); setError(""); }, (e) => setError(sayError(e))), []);
  useEffect(() => {
    setMe(undefined);
    if (uid) void loadMe();
  }, [uid, loadMe]);
  useEffect(() => {
    const before = document.title;
    document.title = "Coordinators, IGNITE Fest";
    const robots = Object.assign(document.createElement("meta"), { name: "robots", content: "noindex, nofollow" });
    document.head.append(robots);
    return () => { document.title = before; robots.remove(); };
  }, []);

  if (!registrationReady) return <Card title="Not connected yet"><p className="mt-3 leading-relaxed text-steel">The site needs its Supabase settings before coordinators can sign in.</p></Card>;
  if (loading) return <div className="min-h-screen bg-mist" />;
  if (!user) return <SignIn />;
  if (error) return <Card title="Something went wrong"><p className="mt-3 leading-relaxed">{error}</p><button className="btn btn-ink mt-4" onClick={() => { void loadMe(); }}>Try again</button><button className="btn mt-4" onClick={signOut}>Sign out</button></Card>;
  if (me === undefined) return <div className="grid min-h-screen place-items-center bg-mist text-steel" role="status">Loading…</div>;
  if (!me || (!me.admin && !me.events.length)) return <Card title="No events yet"><p className="mt-3 leading-relaxed">{user.email} isn't set up to manage an event. Ask a main admin to add it.</p><button className="btn btn-ink mt-4" onClick={signOut}>Sign out</button></Card>;
  if (me.must_change) return <NewPassword onDone={loadMe} />;

  const mine = festEvents.filter((e) => me.events.includes(e.slug));
  const allowed = [...mine.map((e) => e.slug as string), ...(me.admin ? ADMIN_TABS.map(([k]) => k as string) : [])];
  const asked = params.get("tab") ?? "", tab = allowed.includes(asked) ? asked : allowed[0];
  const view = params.get("view") === "responses" ? "responses" : "form";
  const go = (next: string, nextView = "form") => {
    if (next === tab && nextView === view) return;
    if (dirty.current && !window.confirm("Leave without saving your changes?")) return;
    setParams(nextView === "responses" ? { tab: next, view: nextView } : { tab: next });
  };
  const event = festEvent(tab), title = event?.entry?.title ?? event?.title ?? "";
  const pill = (on: boolean) => `min-h-[44px] shrink-0 whitespace-nowrap rounded-full px-4 text-[0.9375rem] font-semibold transition-colors ${on ? "bg-ink text-white" : "hover:bg-ink/[0.09]"}`;

  return (
    <div className="min-h-screen bg-mist text-ink">
      <header className="border-b border-ink/15 bg-paper">
        <div className="wrap flex min-h-[68px] flex-wrap items-center justify-between gap-x-6 gap-y-1 py-2">
          <Link to="/fest" className="display text-lg" onClick={(e) => { if (dirty.current && !window.confirm("Leave without saving your changes?")) e.preventDefault(); }}>IGNITE Fest coordinators</Link>
          <div className="flex min-w-0 items-center gap-3 text-sm"><span className="min-w-0 truncate text-steel">{me.email}</span><button className="btn btn-line-dark !px-4 !text-sm" onClick={() => { if (!dirty.current || window.confirm("Sign out without saving your changes?")) void signOut(); }}><LogOut size={15} /> Sign out</button></div>
        </div>
      </header>
      {allowed.length > 1 && (
        <nav aria-label="Events" className="border-b border-ink/15">
          <div className="wrap flex gap-1 overflow-x-auto py-2.5">
            {mine.map((e) => <button key={e.slug} aria-current={tab === e.slug || undefined} className={pill(tab === e.slug)} onClick={() => go(e.slug)}>{e.title}</button>)}
            {me.admin && <span className="mx-2 my-2 w-px shrink-0 bg-ink/25" aria-hidden="true" />}
            {me.admin && ADMIN_TABS.map(([k, t]) => <button key={k} aria-current={tab === k || undefined} className={pill(tab === k)} onClick={() => go(k)}>{t}</button>)}
          </div>
        </nav>
      )}
      <main className="wrap pt-8">
        {event ? (
          <>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <h1 className="text-[clamp(1.6rem,3vw,2.1rem)] leading-tight">{title}</h1>
              <div className="flex gap-1 rounded-full bg-ink/[0.07] p-1" role="group" aria-label="What to show">
                {(["form", "responses"] as const).map((v) => <button key={v} aria-pressed={view === v} className={pill(view === v)} onClick={() => go(tab, v)}>{v === "form" ? "Form" : "Responses"}</button>)}
              </div>
            </div>
            {!loaded ? <div role="status" className="py-10 text-steel">Loading the form… <button className="ml-2 min-h-[44px] font-semibold underline underline-offset-4" onClick={() => loadForms().catch(() => undefined)}>Try again</button></div>
              : view === "form" ? <FormEditor key={tab} slug={tab} title={title} saved={forms[tab]} driveKey={drive_key} onDirty={onDirty} />
              : <Responses key={tab} slug={tab} form={forms[tab]} driveKey={drive_key} />}
          </>
        ) : (
          <>
            <h1 className="mb-6 text-[clamp(1.6rem,3vw,2.1rem)] leading-tight">{ADMIN_TABS.find(([k]) => k === tab)![1]}</h1>
            {tab === "people" ? <People mine={me.email} /> : tab === "everyone" ? <Everyone /> : loaded && <Settings upi={upi_id} driveKey={drive_key} />}
          </>
        )}
      </main>
    </div>
  );
};

export default Manage;

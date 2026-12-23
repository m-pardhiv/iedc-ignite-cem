import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Check, Copy, Download } from "lucide-react";
import { DESK } from "@/lib/desk";
import { festEvent, festEvents } from "@/lib/festData";
import { loadForms } from "@/lib/festRegistration";
import { downloadCsv, sayError, staff, when, type Person, type Registered, type Removed } from "@/lib/festStaff";

const card = "rounded-[14px] bg-white p-5 sm:p-6";
const label = "mb-1.5 block text-sm font-semibold";
const red = "font-semibold text-[#A81E16]";

const EventTicks = ({ value, onChange, disabled }: { value: string[]; onChange: (v: string[]) => void; disabled?: boolean }) => (
  <div className="flex flex-wrap gap-2">
    {festEvents.map((e) => {
      const on = value.includes(e.slug);
      return (
        <label key={e.slug} className={`flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-flame ${on ? "bg-ink text-white" : "bg-ink/[0.08] hover:bg-ink/[0.14]"} ${disabled ? "pointer-events-none opacity-50" : ""}`}>
          <input type="checkbox" className="sr-only" checked={on} disabled={disabled} onChange={() => onChange(on ? value.filter((s) => s !== e.slug) : [...value, e.slug])} />
          {on && <Check size={15} strokeWidth={3} aria-hidden="true" />}{e.title}
        </label>
      );
    })}
  </div>
);

/** Who can manage which event. */
export const People = ({ mine }: { mine: string }) => {
  const [people, setPeople] = useState<Person[] | null>(null);
  const [mail, setMail] = useState("");
  const [events, setEvents] = useState<string[]>([]);
  const [admin, setAdmin] = useState(false);
  const [given, setGiven] = useState<{ email: string; password: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(() => staff.people().then(setPeople, (e) => setError(sayError(e))), []);
  useEffect(() => { void load(); }, [load]);
  const act = async (job: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try { await job(); await load(); } catch (e) { setError(sayError(e)); }
    setBusy(false);
  };
  const give = (email: string, password: string | null) => { setCopied(false); setGiven(password ? { email, password } : null); };

  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!admin && !events.length) return setError("Tick at least one event for them.");
    void act(async () => {
      const r = await staff.addPerson(mail, events, admin);
      give(r.email, r.password);
      setMail(""); setEvents([]); setAdmin(false);
    });
  };
  const message = given && `You can manage your event's registration form here:\n${window.location.origin}${DESK}\n\nEmail: ${given.email}\nTemporary password: ${given.password}\n\nYou'll choose your own password when you sign in.`;

  return (
    <div className="space-y-4 pb-16">
      <form onSubmit={add} className={card}>
        <h2 className="text-xl">Give someone access</h2>
        <label className="mt-4 block max-w-[420px]"><span className={label}>Their email</span><input className="input" type="email" required maxLength={120} value={mail} onChange={(e) => setMail(e.target.value)} /></label>
        <fieldset className="mt-4"><legend className={label}>Events they run</legend><EventTicks value={events} onChange={setEvents} disabled={admin} /></fieldset>
        <label className="mt-3 flex min-h-[44px] cursor-pointer items-center gap-3 text-[0.9375rem]"><input type="checkbox" className="h-5 w-5 accent-[#17505F]" checked={admin} onChange={(e) => setAdmin(e.target.checked)} /> Main admin: every event, payments and this page</label>
        {error && <p role="alert" className={`mt-2 ${red}`}>{error}</p>}
        <button className="btn btn-flame mt-3" disabled={busy}>Give access</button>
      </form>

      {message && (
        <div className="rounded-[14px] bg-ink p-5 text-white sm:p-6" role="status">
          <h3 className="text-lg">Send this to {given.email}</h3>
          <p className="mt-1 text-[0.9375rem] text-white/80">The site doesn't email it. The password is shown only this once.</p>
          <p className="mt-4 whitespace-pre-line break-words rounded-[10px] bg-white/[0.08] p-4 leading-relaxed">{message}</p>
          <button type="button" className="btn btn-flame mt-4" onClick={() => navigator.clipboard.writeText(message).then(() => setCopied(true), () => setError("Copying is blocked in this browser. Select the text instead."))}>{copied ? <Check size={16} /> : <Copy size={16} />} {copied ? "Copied" : "Copy message"}</button>
        </div>
      )}

      <h2 className="pt-5 text-xl">People with access</h2>
      {!people && !error && <p className="text-steel" role="status">Loading…</p>}
      <ul className="space-y-3">
        {people?.map((p) => (
          <li key={p.user_id} className={card}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="min-w-0 break-all font-semibold">{p.email} <span className="font-medium text-steel">{p.admin ? "· Main admin" : ""}{p.waiting ? " · Hasn't chosen a password yet" : ""}</span></p>
              {p.email !== mine && (
                <div className="flex flex-wrap gap-2">
                  <button className="btn btn-line-dark !text-sm" disabled={busy} onClick={() => window.confirm(`Give ${p.email} a new temporary password? The old one stops working.`) && act(async () => give(p.email, await staff.resetPerson(p.user_id)))}>New password</button>
                  <button className="btn !text-sm text-[#A81E16] hover:bg-[#A81E16]/10" disabled={busy} onClick={() => window.confirm(`Remove access for ${p.email}?`) && act(() => staff.removePerson(p.user_id))}>Remove</button>
                </div>
              )}
            </div>
            {!p.admin && <div className="mt-3"><EventTicks value={p.events} disabled={busy} onChange={(evs) => act(() => staff.addPerson(p.email, evs, false))} /></div>}
          </li>
        ))}
      </ul>
    </div>
  );
};

/** Everybody with a Fest Pass, whatever they joined. */
export const Everyone = () => {
  const [rows, setRows] = useState<Registered[] | null>(null);
  const [find, setFind] = useState("");
  const [error, setError] = useState("");
  const [gone, setGone] = useState<Removed[]>([]);
  const load = useCallback(() => Promise.all([staff.everyone().then(setRows), staff.removed().then(setGone)]).then(() => undefined, (e) => setError(sayError(e))), []);
  useEffect(() => { void load(); }, [load]);
  if (!rows) return <p role="status" className={error ? red : "py-10 text-steel"}>{error || "Loading…"}</p>;
  const name = (slug: string) => festEvent(slug)?.title ?? slug;
  const joined = (r: Registered) => r.events.map((e) => `${name(e.event)}${e.status === "waitlist" ? " (waitlist)" : ""}`).join(", ");
  const needle = find.trim().toLowerCase();
  const shown = rows.filter((r) => !needle || [r.name, r.register_no, r.pass_id, r.phone].some((v) => v.toLowerCase().includes(needle)));
  return (
    <div className="pb-16">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-semibold">{rows.length ? `${rows.length} ${rows.length === 1 ? "student has" : "students have"} a Fest Pass` : "Nobody has registered yet"}</p>
        <button className="btn btn-ink disabled:opacity-50" disabled={!rows.length} onClick={() => downloadCsv("fest-pass-list", [["Registered", "Pass ID", "Name", "Register number", "Year", "Branch", "Phone", "Email", "Events"], ...rows.map((r) => [when(r.at), r.pass_id, r.name, r.register_no, r.year, r.branch, r.phone, r.email, joined(r)])])}><Download size={16} /> Download</button>
      </div>
      {rows.length > 5 && <input className="input mt-4 max-w-[420px]" type="search" placeholder="Find a name, register number or pass ID" aria-label="Find a student" value={find} onChange={(e) => setFind(e.target.value)} />}
      <ul className="mt-5 divide-y divide-ink/15 rounded-[14px] bg-white px-5">
        {shown.map((r) => (
          <li key={r.pass_id} className="grid gap-x-6 gap-y-1 py-3.5 sm:grid-cols-[1.2fr_1fr_1.6fr]">
            <span className="min-w-0"><span className="block break-words font-semibold">{r.name}</span><span className="text-sm text-steel">{r.register_no}</span></span>
            <span className="text-[0.9375rem]">{r.pass_id}<span className="block text-sm text-steel">{r.phone}</span></span>
            <span className="text-[0.9375rem]">{joined(r) || <span className="text-steel">Pass only</span>}</span>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className={`mt-4 ${red}`}>{error}</p>}
      {gone.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl">Removed entries</h2>
          <p className="mt-1.5 text-[0.9375rem] text-steel">Taken off an event by a coordinator. Put one back if it was a mistake.</p>
          <ul className="mt-4 divide-y divide-ink/15 rounded-[14px] bg-white px-5">
            {gone.map((g) => (
              <li key={g.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span className="min-w-0"><span className="block break-words font-semibold">{g.name}, {name(g.event)}</span><span className="block break-all text-sm text-steel">{g.register_no}, removed {when(g.at)}{g.by ? ` by ${g.by}` : ""}</span></span>
                <button className="btn btn-line-dark !text-sm" onClick={() => { setError(""); staff.restore(g.id).then(load, (e) => setError(sayError(e))); }}>Put back</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

/** Things that apply to the whole fest. */
export const Settings = ({ upi: savedUpi, driveKey }: { upi: string; driveKey: string }) => {
  const [upi, setUpi] = useState(savedUpi);
  const [key, setKey] = useState(driveKey);
  const [note, setNote] = useState<{ good: boolean; text: string } | null>(null);
  const save = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await staff.saveSettings(upi, key);
      setNote({ good: true, text: "Saved. It's live on the site." });
      loadForms().catch(() => undefined);
    } catch (err) {
      const m = err instanceof Error ? err.message : "";
      setNote({ good: false, text: m === "bad_upi" ? "That doesn't look like a UPI ID. It should be like name@bank." : m === "bad_key" ? "That doesn't look like a Google API key." : sayError(err) });
    }
  };
  return (
    <form onSubmit={save} className="space-y-4 pb-16" onChange={() => setNote(null)}>
      <section className={card}>
        <h2 className="text-xl">Payments</h2>
        <label className="mt-4 block max-w-[420px]"><span className={label}>UPI ID for all fees</span><input className="input" autoComplete="off" spellCheck={false} placeholder="name@bank" value={upi} onChange={(e) => setUpi(e.target.value)} /></label>
        <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-steel">Students send every fee here, so check it carefully. While it's empty, nobody is asked to pay and fees are marked as pending.</p>
      </section>
      <section className={card}>
        <h2 className="text-xl">Checking Google Drive uploads</h2>
        <label className="mt-4 block max-w-[420px]"><span className={label}>Google API key (optional)</span><input className="input" autoComplete="off" spellCheck={false} value={key} onChange={(e) => setKey(e.target.value)} /></label>
        <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-steel">With a key, the site looks inside each shared folder for a file named with the student's register number. Without one, students tick a box to say they've uploaded. Make it in Google Cloud Console: switch on the Google Drive API, create an API key, and limit it to that API and this website's address.</p>
      </section>
      {note && <p role="status" className={note.good ? "font-semibold text-[#1C6B47]" : red}>{note.text}</p>}
      <button className="btn btn-flame">Save</button>
    </form>
  );
};

import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Copy, ExternalLink, Plus, Trash2, X } from "lucide-react";
import QuestionField from "@/components/fest/QuestionField";
import { filesIn, folderId, isGoogleLink } from "@/lib/drive";
import { loadForms, type Answers, type EventForm, type Question, type QuestionType } from "@/lib/festRegistration";
import { sayError, staff } from "@/lib/festStaff";

const TYPES: [QuestionType, string][] = [
  ["one", "Multiple choice"], ["many", "Checkboxes"], ["list", "Dropdown"], ["short", "Short answer"],
  ["long", "Paragraph"], ["number", "Number"], ["date", "Date"], ["drive", "Google Drive upload"],
];
const picks = (t: QuestionType) => t === "one" || t === "many" || t === "list";
const newId = () => `q${Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => (b % 36).toString(36)).join("")}`;
const newQuestion = (type: QuestionType): Question => ({
  id: newId(), type, label: type === "drive" ? "Upload your file" : "", help: "", required: false,
  ...(picks(type) && { options: ["", ""] }), ...(type === "drive" && { link: "" }),
});
/** Drops empty options and anything left over from another question type. */
const tidy = (q: Question): Question => ({
  id: q.id, type: q.type, label: q.label.trim(), help: q.help.trim(), required: q.required,
  ...(picks(q.type) && { options: (q.options ?? []).map((o) => o.trim()).filter(Boolean) }), ...(q.type === "drive" && { link: (q.link ?? "").trim() }),
});
const wrongWith = (raw: Question): string => {
  const q = tidy(raw);
  if (!q.label) return "Write the question.";
  if (q.options && !q.options.length) return "Add at least one option.";
  if (q.options && new Set(q.options).size < q.options.length) return "Two options are the same.";
  if (q.type === "drive" && !isGoogleLink(q.link!)) return "Paste the full Google Drive folder link. It starts with https://drive.google.com/";
  return "";
};

const card = "rounded-[14px] bg-white p-5 sm:p-6";
const label = "mb-1.5 block text-sm font-semibold";
const iconBtn = "grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-ink/[0.08] disabled:opacity-30 disabled:hover:bg-transparent";

const Switch = ({ on, onChange, children }: { on: boolean; onChange: (on: boolean) => void; children: React.ReactNode }) => (
  <label className="flex min-h-[44px] cursor-pointer items-center gap-3 font-semibold">
    <input type="checkbox" role="switch" className="peer sr-only" checked={on} onChange={(e) => onChange(e.target.checked)} />
    <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-flame ${on ? "bg-petrol2" : "bg-ink/30"}`} aria-hidden="true">
      <span className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-white transition-transform duration-200 ${on ? "translate-x-5" : ""}`} />
    </span>
    {children}
  </label>
);

/** Whether Google lets the site see the folder. Only when a main admin has added a key. */
const FolderCheck = ({ link, driveKey }: { link: string; driveKey: string }) => {
  const id = folderId(link), [state, setState] = useState("");
  useEffect(() => {
    if (!id || !driveKey) return setState("");
    let live = true;
    const t = setTimeout(() => {
      filesIn(id, driveKey).then(() => live && setState("yes"), () => live && setState("no"));
    }, 500);
    return () => { live = false; clearTimeout(t); };
  }, [id, driveKey]);
  if (!state) return null;
  return <p role="status" className={`mt-2 text-sm font-semibold ${state === "yes" ? "text-[#1C6B47]" : "text-[#A81E16]"}`}>{state === "yes" ? "The site can see this folder, so uploads will be checked." : "The site can't open this folder. Set its sharing to \"Anyone with the link\"."}</p>;
};

const QuestionCard = ({ q, at, last, error, driveKey, onChange, onMove, onCopy, onRemove }: {
  q: Question; at: number; last: boolean; error: string; driveKey: string;
  onChange: (change: Partial<Question>) => void; onMove: (by: 1 | -1) => void; onCopy: () => void; onRemove: () => void;
}) => {
  const options = q.options ?? [];
  const setOption = (i: number, v: string) => onChange({ options: options.map((o, k) => (k === i ? v : o)) });
  const focusOption = (i: number) => setTimeout(() => document.getElementById(`${q.id}-${i}`)?.focus());
  const link = (q.link ?? "").trim();
  return (
    <li id={q.id} className={card}>
      <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
        <label><span className={label}>Question {at + 1}</span><input id={`${q.id}-label`} className="input" maxLength={300} value={q.label} aria-invalid={!!error && !q.label.trim()} onChange={(e) => onChange({ label: e.target.value })} /></label>
        <label>
          <span className={label}>Answer type</span>
          <select className="input" value={q.type} onChange={(e) => { const type = e.target.value as QuestionType; onChange({ type, ...(picks(type) && !options.length && { options: ["", ""] }) }); }}>
            {TYPES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </label>
      </div>

      {picks(q.type) && (
        <div className="mt-4">
          <p className={label}>Options</p>
          <ul className="space-y-2">
            {options.map((o, i) => (
              <li key={i} className="flex items-center gap-1.5">
                <input
                  id={`${q.id}-${i}`} className="input" maxLength={200} placeholder={`Option ${i + 1}`} aria-label={`Option ${i + 1}`} value={o}
                  onChange={(e) => setOption(i, e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onChange({ options: [...options.slice(0, i + 1), "", ...options.slice(i + 1)] }); focusOption(i + 1); } }}
                  onPaste={(e) => { // a pasted list becomes one option per line
                    const lines = e.clipboardData.getData("text").split(/\r?\n/).map((l) => l.trim().slice(0, 200)).filter(Boolean);
                    if (lines.length < 2) return;
                    e.preventDefault();
                    onChange({ options: [...options.slice(0, i), ...lines, ...options.slice(i + 1)].slice(0, 60) });
                  }}
                />
                <button type="button" className={iconBtn} disabled={options.length < 2} onClick={() => onChange({ options: options.filter((_, k) => k !== i) })} aria-label={`Remove option ${i + 1}`}><X size={17} /></button>
              </li>
            ))}
          </ul>
          {options.length < 60 && <button type="button" onClick={() => { onChange({ options: [...options, ""] }); focusOption(options.length); }} className="mt-1 inline-flex min-h-[44px] items-center gap-2 rounded px-1 text-[0.9375rem] font-semibold underline-offset-4 hover:underline"><Plus size={16} /> Add option</button>}
        </div>
      )}

      {q.type === "drive" && (
        <div className="mt-4">
          <label><span className={label}>Google Drive folder link</span><input className="input" type="url" maxLength={400} placeholder="https://drive.google.com/drive/folders/..." value={q.link ?? ""} aria-invalid={!!error && !isGoogleLink(link)} onChange={(e) => onChange({ link: e.target.value })} /></label>
          {isGoogleLink(link) && <a href={link} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold underline underline-offset-4">Open the link to test it <ExternalLink size={14} /></a>}
          <FolderCheck link={link} driveKey={driveKey} />
          <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-steel">Files go to your Drive, not this site. In Google Drive, open Share, set "Anyone with the link" to <strong>Editor</strong>, then copy the link. Everyone with the link can also open and delete files in that folder, so use it for posters and decks, not ID cards or other private documents. For those, paste a Google Form link here instead.</p>
        </div>
      )}

      <label className="mt-4 block"><span className={label}>Help text (optional)</span><input className="input" maxLength={500} value={q.help} onChange={(e) => onChange({ help: e.target.value })} /></label>
      {error && <p className="mt-3 font-semibold text-[#A81E16]" role="alert">{error}</p>}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-ink/15 pt-3">
        <Switch on={q.required} onChange={(required) => onChange({ required })}>Required</Switch>
        <div className="flex">
          <button type="button" className={iconBtn} disabled={at === 0} onClick={() => onMove(-1)} aria-label={`Move question ${at + 1} up`}><ArrowUp size={18} /></button>
          <button type="button" className={iconBtn} disabled={last} onClick={() => onMove(1)} aria-label={`Move question ${at + 1} down`}><ArrowDown size={18} /></button>
          <button type="button" className={iconBtn} onClick={onCopy} aria-label={`Duplicate question ${at + 1}`}><Copy size={17} /></button>
          <button type="button" className={iconBtn} onClick={onRemove} aria-label={`Delete question ${at + 1}`}><Trash2 size={17} /></button>
        </div>
      </div>
    </li>
  );
};

/** One event's registration form, with a live preview of what students see. */
const FormEditor = ({ slug, title, saved, driveKey, onDirty }: { slug: string; title: string; saved: EventForm; driveKey: string; onDirty: (dirty: boolean) => void }) => {
  const [form, setForm] = useState(saved);
  const [base, setBase] = useState(saved);
  const [cap, setCap] = useState(saved.capacity === null ? "" : String(saved.capacity));
  const [state, setState] = useState<"idle" | "saving" | "saved" | "conflict">("idle");
  const [error, setError] = useState("");
  const [tried, setTried] = useState(false);
  const [look, setLook] = useState(false);
  const [answers, setAnswers] = useState<Answers>({});

  const dirty = useMemo(() => { const pick = ({ left: _l, version: _v, ...f }: EventForm) => JSON.stringify(f); return pick(form) !== pick(base); }, [form, base]);
  useEffect(() => { onDirty(dirty); return () => onDirty(false); }, [dirty, onDirty]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (change: Partial<EventForm>) => { setForm((f) => ({ ...f, ...change })); setState((s) => (s === "saved" ? "idle" : s)); };
  const setQuestions = (change: (q: Question[]) => Question[]) => { setForm((f) => ({ ...f, questions: change(f.questions) })); setState((s) => (s === "saved" ? "idle" : s)); };
  const add = (type: QuestionType) => {
    const q = newQuestion(type);
    setQuestions((all) => [...all, q]);
    setTimeout(() => document.getElementById(`${q.id}-label`)?.focus());
  };
  const whole = (v: string, max: number) => Math.min(max, Number(v.replace(/\D/g, "")) || 0);

  const save = async () => {
    setTried(true);
    const bad = form.questions.find(wrongWith);
    if (bad) {
      setError("One of the questions needs fixing first.");
      document.getElementById(bad.id)?.scrollIntoView({ block: "center" });
      return;
    }
    setError("");
    setState("saving");
    const clean = { ...form, intro: form.intro.trim(), questions: form.questions.map(tidy) };
    try {
      const version = await staff.saveForm(slug, clean);
      setForm({ ...clean, version });
      setBase({ ...clean, version });
      setState("saved");
      setTried(false);
      loadForms().catch(() => undefined);
    } catch (err) {
      if (err instanceof Error && err.message === "conflict") return setState("conflict");
      setState("idle");
      setError(sayError(err));
    }
  };
  const reset = (to: EventForm) => { setForm(to); setBase(to); setCap(to.capacity === null ? "" : String(to.capacity)); setTried(false); setError(""); setState("idle"); };

  const team = form.mates_max > 0;
  return (
    <div className="grid gap-6 pb-36 lg:grid-cols-[1.35fr_1fr] lg:gap-8">
      <div className="min-w-0 space-y-4">
        <section className={card}>
          <Switch on={form.open} onChange={(open) => set({ open })}>{form.open ? "Taking registrations" : "Closed to registrations"}</Switch>
          <label className="mt-4 block"><span className={label}>Message at the top (optional)</span><textarea className="input" rows={3} maxLength={1000} value={form.intro} onChange={(e) => set({ intro: e.target.value })} /></label>
        </section>

        <section className={card}>
          <h3 className="text-lg">Entry</h3>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <label><span className={label}>Fee (₹)</span><input className="input" inputMode="numeric" value={form.fee} onChange={(e) => set({ fee: whole(e.target.value, 5000) })} /></label>
            <label><span className={label}>Smallest team</span><select className="input" value={form.mates_min} onChange={(e) => { const n = Number(e.target.value); set({ mates_min: n, mates_max: Math.max(n, form.mates_max) }); }}>{Array.from({ length: 15 }, (_, i) => <option key={i} value={i}>{i + 1}</option>)}</select></label>
            <label><span className={label}>Largest team</span><select className="input" value={form.mates_max} onChange={(e) => { const n = Number(e.target.value); set({ mates_max: n, mates_min: Math.min(n, form.mates_min) }); }}>{Array.from({ length: 15 }, (_, i) => <option key={i} value={i}>{i + 1}</option>)}</select></label>
            <label><span className={label}>{team ? "Team limit" : "Places"}</span><input className="input" inputMode="numeric" placeholder="No limit" value={cap} onChange={(e) => { const n = whole(e.target.value, 5000); setCap(n ? String(n) : ""); set({ capacity: n || null }); }} /></label>
          </div>
          {form.capacity !== null && (
            <label className="mt-4 block max-w-[300px]"><span className={label}>When it fills up</span><select className="input" value={form.when_full} onChange={(e) => set({ when_full: e.target.value as EventForm["when_full"] })}><option value="close">Stop registrations</option><option value="waitlist">Start a waitlist</option></select></label>
          )}
          {form.fee > 0 && <div className="mt-3"><Switch on={form.cash_ok} onChange={(cash_ok) => set({ cash_ok })}>Can be paid in cash at the event</Switch></div>}
        </section>

        <section className="px-1 pt-3">
          <h3 className="text-lg">Questions</h3>
          <p className="mt-1.5 max-w-[62ch] text-[0.9375rem] leading-relaxed text-steel">Name, register number, year, branch, phone and email are always asked{team ? ", along with a team name and each member's name and register number" : ""}. Add anything else you need here.</p>
        </section>
        <ol className="space-y-4">
          {form.questions.map((q, i) => (
            <QuestionCard
              key={q.id} q={q} at={i} last={i === form.questions.length - 1} error={tried ? wrongWith(q) : ""} driveKey={driveKey}
              onChange={(change) => setQuestions((all) => all.map((x) => (x.id === q.id ? { ...x, ...change } : x)))}
              onMove={(by) => setQuestions((all) => { const next = [...all]; [next[i], next[i + by]] = [next[i + by], next[i]]; return next; })}
              onCopy={() => setQuestions((all) => [...all.slice(0, i + 1), { ...q, id: newId() }, ...all.slice(i + 1)].slice(0, 40))}
              onRemove={() => setQuestions((all) => all.filter((x) => x.id !== q.id))}
            />
          ))}
        </ol>
        {form.questions.length < 40 && (
          <div className="rounded-[14px] border border-dashed border-ink/35 p-5">
            <p className="font-semibold">Add a question</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {TYPES.map(([type, name]) => <button key={type} type="button" onClick={() => add(type)} className="btn btn-line-dark !min-h-[44px] !px-4 !text-sm"><Plus size={15} /> {name}</button>)}
            </div>
          </div>
        )}
      </div>

      <aside className="min-w-0 lg:sticky lg:top-6 lg:max-h-[calc(100svh-7.5rem)] lg:self-start lg:overflow-y-auto lg:rounded-[14px]" data-lenis-prevent>
        <button type="button" className="btn btn-line-dark w-full lg:hidden" aria-expanded={look} onClick={() => setLook((v) => !v)}>{look ? "Hide preview" : "See what students see"}</button>
        <div className={`${look ? "mt-4" : "hidden"} rounded-[14px] bg-petrol2 p-5 text-white lg:mt-0 lg:block lg:p-6`}>
          <p className="text-sm text-white/80">Preview</p>
          <p className="display mt-1 text-xl">{title}</p>
          {form.intro && <p className="mt-3 whitespace-pre-line break-words leading-relaxed text-white/90">{form.intro}</p>}
          <div className="mt-5 space-y-5">
            {form.questions.map((q) => <QuestionField key={`${q.id}${q.type}`} q={q} registerNo="" driveKey="" value={answers[q.id]} onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))} />)}
            {!form.questions.length && <p className="text-[0.9375rem] text-white/80">Only the basic details so far. Questions you add show up here.</p>}
          </div>
        </div>
      </aside>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-ink/15 bg-paper" role="region" aria-label="Save">
        <div className="wrap flex min-h-[72px] flex-wrap items-center justify-between gap-x-5 gap-y-2 py-3">
          <p role="status" className={`min-w-0 flex-1 text-[0.9375rem] font-semibold ${error || state === "conflict" ? "text-[#A81E16]" : ""}`}>
            {error || (state === "conflict" ? "Someone else saved this form while you were editing." : dirty ? "Unsaved changes" : state === "saved" ? "Saved. It's live on the site." : "Everything is saved")}
          </p>
          <div className="flex gap-2">
            {state === "conflict" ? (
              <button type="button" className="btn btn-ink" onClick={async () => { const live = await staffForm(slug); if (live) reset(live); }}>Load their version</button>
            ) : (
              <>
                {dirty && <button type="button" className="btn btn-line-dark" onClick={() => reset(base)}>Undo all</button>}
                <button type="button" className="btn btn-flame disabled:opacity-50" disabled={!dirty || state === "saving"} onClick={save}>{state === "saving" ? "Saving…" : "Save"}</button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const staffForm = async (slug: string) => {
  const live = await loadForms().catch(() => undefined);
  return live?.events[slug];
};

export default FormEditor;

import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Plus, Trash2 } from "lucide-react";
import EmberField from "@/components/EmberField";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Emblem from "@/components/fest/Emblem";
import FestPass from "@/components/fest/FestPass";
import QuestionField from "@/components/fest/QuestionField";
import { fest, festEvent, festEvents, formatDay, registrationClosed } from "@/lib/festData";
import { inWords, loadForms, newRequest, register, registrationReady, useFestForms, type Answers, type EventForm, type Mate, type Pass } from "@/lib/festRegistration";
import { usePageScroll } from "@/lib/scroll";

const listed = festEvents.filter((e) => e.entry);
const titleOf = (slug: string) => festEvent(slug)?.entry?.title ?? festEvent(slug)?.title ?? "That event";
const YEARS = ["First year", "Second year", "Third year", "Fourth year"];
/** Accepts a pasted "+91 98765 43210" and keeps the ten digits. */
const tenDigits = (v: string) => v.replace(/\D/g, "").replace(/^(91|0)(?=\d{10})/, "").slice(0, 10);
const blank = (): Mate => ({ name: "", register_no: "" });

interface Draft { name: string; mates: Mate[]; answers: Answers; cash: boolean }
const start = (form: EventForm): Draft => ({ name: "", mates: Array.from({ length: form.mates_min }, blank), answers: {}, cash: false });

const problems: Record<string, string> = {
  already_registered: "This register number already has a Fest Pass. To join more events, choose \"I already have a pass\" at the top. If it wasn't you who registered, ask the IEDC team.",
  no_pass: "That pass ID and register number don't match. Check both, or ask the IEDC team.",
  closed: "Online registration has closed. You can still register on the spot while places remain.",
  invalid: "Something in the form doesn't look right. Check the phone number, email and register numbers, then try again.",
};
const explain = (message: string) => {
  const [code, slug] = message.split(":"), title = slug && titleOf(slug);
  if (code === "full") return `${title} filled up just now. Untick it to register for the rest. If you already paid, keep the UTR and ask the IEDC team.`;
  if (code === "team_size") return `The team size for ${title} doesn't match what its coordinators allow. Check the members and try again.`;
  if (code === "not_open") return `${title} isn't taking registrations right now. Untick it to register for the rest.`;
  if (code === "already_in") return `This pass is already registered for ${title}. Untick it and try again.`;
  if (code === "answers") return `The ${title} form was updated, or one of its answers is missing. Check its questions and try again.`;
  return problems[code] ?? "We lost the connection before we could confirm your registration. Check your internet and press the button again. You won't be registered twice.";
};

const Field = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => (
  <label className="block">
    <span className="mb-1.5 block text-sm font-medium text-white/85">{label}</span>
    {children}
    {hint && <span className="mt-1.5 block text-sm text-white/70">{hint}</span>}
  </label>
);

const FestRegister = () => {
  usePageScroll();
  const [params] = useSearchParams();
  const { events: forms, upi_id, drive_key, loaded } = useFestForms();
  const [adding, setAdding] = useState(false);
  const [passId, setPassId] = useState("");
  const [me, setMe] = useState({ name: "", register_no: "", year: "", branch: "", phone: "", email: "" });
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [utr, setUtr] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [pass, setPass] = useState<Pass | null>(null);
  const done = useRef<HTMLHeadingElement>(null);
  const sent = useRef({ what: "", request: "" });
  const closed = registrationClosed();

  const set = (key: keyof typeof me) => (e: { target: { value: string } }) => setMe((m) => ({ ...m, [key]: e.target.value }));
  const toggle = (slug: string) =>
    setDrafts((all) => {
      if (all[slug]) {
        const { [slug]: _gone, ...rest } = all;
        return rest;
      }
      return { ...all, [slug]: start(forms[slug]) };
    });
  const edit = (slug: string, change: (d: Draft) => Partial<Draft>) => setDrafts((all) => ({ ...all, [slug]: { ...all[slug], ...change(all[slug]) } }));

  // Arriving from an event's own button ticks that event.
  const wanted = params.get("event"), came = useRef("");
  useEffect(() => {
    if (!wanted || came.current === wanted || !forms[wanted]?.open || (registrationReady && !loaded)) return;
    came.current = wanted;
    setDrafts((all) => (all[wanted] ? all : { ...all, [wanted]: start(forms[wanted]) }));
  }, [wanted, forms, loaded]);

  // If an coordinator changes a team size meanwhile, keep what was typed and fit it to the new size.
  useEffect(() => {
    setDrafts((all) => {
      let changed = false;
      const next = Object.fromEntries(Object.entries(all).map(([slug, d]) => {
        const { mates_min: min, mates_max: max } = forms[slug];
        if (d.mates.length >= min && d.mates.length <= max) return [slug, d];
        changed = true;
        return [slug, { ...d, mates: [...d.mates, ...Array.from({ length: Math.max(0, min - d.mates.length) }, blank)].slice(0, max) }];
      }));
      return changed ? next : all;
    });
  }, [forms]);

  useEffect(() => {
    if (!pass) return;
    done.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [pass]);

  const picked = listed.filter((e) => drafts[e.slug]);
  const waits = (slug: string) => forms[slug].left === 0 && forms[slug].when_full === "waitlist";
  const upi = useMemo(
    () => picked.reduce((sum, { slug }) => sum + (forms[slug].left === 0 || (forms[slug].cash_ok && drafts[slug].cash) ? 0 : forms[slug].fee), 0),
    [picked, forms, drafts]
  );
  const detail = adding ? me.register_no.toUpperCase() : [me.register_no.toUpperCase(), YEARS[Number(me.year) - 1], me.branch].filter(Boolean).join(", ");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!registrationReady || sending) return;
    if (adding && !picked.length) return setError("Tick at least one event to add to your pass.");
    setSending(true);
    setError("");
    const entries = picked.map(({ slug }) => {
      const { name, mates, answers, cash } = drafts[slug];
      // Only the questions the form has now.
      const asked = Object.fromEntries(forms[slug].questions.flatMap((q) => (answers[q.id]?.length ? [[q.id, answers[q.id]]] : [])));
      return { event: slug, team_name: name, mates, answers: asked, cash: cash && forms[slug].cash_ok };
    });
    try {
      const application = { utr: upi ? utr : "", entries, ...(adding ? { pass_id: passId, register_no: me.register_no } : me) };
      const what = JSON.stringify(application);
      if (sent.current.what !== what) sent.current = { what, request: newRequest() };
      setPass(await register(application, sent.current.request));
    } catch (err) {
      setError(explain(err instanceof Error ? err.message : ""));
      loadForms().catch(() => undefined);
    }
    setSending(false);
  };

  const shell = (main: ReactNode, side: ReactNode) => (
    <div className="min-h-screen bg-ink text-white">
      <Header />
      <main className="stage-bg overflow-clip pb-24 pt-28 [--gx:78%] [--gy:26rem] md:pt-32">
        <EmberField />
        <div className="wrap">
          <Link to="/fest" className="-ml-1 inline-flex min-h-[44px] items-center gap-2 rounded px-1 text-[0.9375rem] font-medium text-white/85 underline-offset-4 hover:underline"><ArrowLeft size={16} /> Back to the fest</Link>
          <div className="mt-3 grid gap-12 lg:grid-cols-[1.55fr_1fr] lg:gap-16">
            <div className="min-w-0">{main}</div>
            <aside className="lg:sticky lg:top-28 lg:self-start">{side}</aside>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );

  if (pass) {
    const inCash = pass.fee_total - pass.online;
    return shell(
      <>
        <h1 ref={done} tabIndex={-1} className="text-[clamp(2rem,4vw,3rem)] leading-[1.05] focus:outline-none">{adding ? "Added to your pass" : "You're in"}, {pass.name.split(" ")[0]}.</h1>
        <p className="lede mt-4 max-w-[52ch] text-white/85">This is your registration ID. Take a screenshot and show it at check-in on {formatDay(fest.startDate)}. You'll also need it to add more events later.</p>
        <p className="display mt-7 text-[clamp(2.25rem,6vw,3.5rem)] leading-none text-gold">{pass.pass_id}</p>
        {pass.entries.filter((x) => x.status === "waitlist").map((x) => (
          <p key={x.event} className="mt-6 max-w-[56ch] text-white/85">{titleOf(x.event)} is full, so you're on its waitlist. There is nothing to pay for it now.</p>
        ))}
        {pass.online > 0 && <p className="mt-6 max-w-[56ch] text-white/85">{pass.paid ? `Your ₹${pass.online} payment will be checked against the UTR number you gave.` : `Your fee of ₹${pass.online} is still to be paid.`}</p>}
        {inCash > 0 && <p className="mt-6 max-w-[56ch] text-white/85">Bring ₹{inCash} in cash to pay at the event.</p>}
        <Link to="/fest#schedule" className="btn btn-flame mt-8">See the schedule <ArrowRight size={16} /></Link>
      </>,
      <motion.div initial={{ scale: 0.9, rotate: -3 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 180, damping: 13 }}>
        <FestPass name={pass.name} detail={detail} passId={pass.pass_id} events={pass.entries.map((x) => ({ event: festEvent(x.event)!, waitlist: x.status === "waitlist" }))} />
      </motion.div>
    );
  }

  return shell(
    <>
      <h1 className="text-[clamp(2rem,4vw,3rem)] leading-[1.05]">Get your Fest Pass</h1>
      <p className="lede mt-4 max-w-[54ch] text-white/85">Free, one per student, good for both days. {closed ? problems.closed : `Online registration closes on ${formatDay(fest.registrationCloses)}.`}</p>
      {!closed && !registrationReady && (
        <p className="mt-6 rounded-[12px] bg-gold px-5 py-4 font-medium text-ink" role="status">Registration opens here soon. You can look through the form, but it can't be sent yet.</p>
      )}

      {!closed && (
        <form onSubmit={submit} className="mt-8">
          <div className="inline-flex flex-wrap gap-1 rounded-[24px] bg-white/[0.07] p-1" role="group" aria-label="Do you have a Fest Pass?">
            {["I'm new here", "I already have a pass"].map((t, i) => (
              <button key={t} type="button" aria-pressed={adding === !!i} onClick={() => { setAdding(!!i); setError(""); }} className={`min-h-[44px] rounded-full px-5 text-[0.9375rem] font-semibold transition-colors ${adding === !!i ? "bg-white text-ink" : "hover:bg-white/10"}`}>{t}</button>
            ))}
          </div>

          <fieldset className="mt-9">
            <legend className="display text-xl">{adding ? "Your pass" : "About you"}</legend>
            {adding && <p className="mt-2 text-white/80">Add more events to the pass you already have.</p>}
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              {adding ? (
                <Field label="Pass ID" hint="Starts with IG27"><input className="field uppercase" required maxLength={20} autoCapitalize="characters" value={passId} onChange={(e) => setPassId(e.target.value)} /></Field>
              ) : (
                <Field label="Name"><input className="field" autoComplete="name" required minLength={2} maxLength={80} value={me.name} onChange={set("name")} /></Field>
              )}
              <Field label="Register number"><input className="field uppercase" required minLength={3} maxLength={30} autoCapitalize="characters" value={me.register_no} onChange={set("register_no")} /></Field>
              {!adding && (
                <>
                  <Field label="Year">
                    <select className="field" required value={me.year} onChange={set("year")}>
                      <option value="" disabled>Choose your year</option>
                      {YEARS.map((y, i) => <option key={y} value={i + 1}>{y}</option>)}
                    </select>
                  </Field>
                  <Field label="Branch"><input className="field" required minLength={2} maxLength={60} value={me.branch} onChange={set("branch")} /></Field>
                  <Field label="Phone" hint="10 digits, no country code"><input className="field" type="tel" inputMode="numeric" autoComplete="tel-national" required pattern="[6-9][0-9]{9}" title="A 10-digit Indian mobile number" value={me.phone} onChange={(e) => set("phone")({ target: { value: tenDigits(e.target.value) } })} /></Field>
                  <Field label="Email"><input className="field" type="email" autoComplete="email" required maxLength={120} value={me.email} onChange={set("email")} /></Field>
                </>
              )}
            </div>
          </fieldset>

          <fieldset className="mt-12">
            <legend className="display text-xl">What are you joining?</legend>
            <p className="mt-2 text-white/80">Tick as many as you like{adding ? "" : ", or none"}. For a team event, only one of you fills in the team.</p>
            <div className="mt-5 space-y-3">
              {listed.map((ev) => {
                const form = forms[ev.slug], draft = drafts[ev.slug], { left } = form;
                if (!form.open && ev.entry!.closed) return null;
                const team = form.mates_max > 0, words = inWords(ev, form);
                const shut = !form.open || (left === 0 && form.when_full === "close");
                const status = !form.open ? "Not open now" : shut ? "Full" : left === 0 ? "Full. Join the waitlist" : left !== null ? `${left} ${left === 1 ? "slot" : "slots"} left` : words.places;
                // A note about an unconfirmed detail goes once the coordinator has set it.
                const note = words.team === ev.team && ev.entry!.note;
                const more = team || note || form.intro || form.questions.length > 0 || (form.cash_ok && form.fee > 0);
                return (
                  <div key={ev.slug} className={`rounded-[14px] transition-colors duration-300 ${draft ? "bg-petrol2" : "bg-white/[0.06] hover:bg-white/[0.1]"} ${shut && !draft ? "opacity-60" : ""}`}>
                    <label className={`flex items-center gap-4 p-4 sm:px-5 ${shut && !draft ? "cursor-not-allowed" : "cursor-pointer"}`}>
                      <input type="checkbox" className="peer sr-only" checked={!!draft} disabled={shut && !draft} onChange={() => toggle(ev.slug)} />
                      <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-flame ${draft ? "bg-flame text-ink" : "bg-white/15"}`} aria-hidden="true">{draft && <Check size={17} strokeWidth={3} />}</span>
                      <span className="min-w-0 flex-1 gap-4 sm:flex sm:items-center sm:justify-between">
                        <span className="block min-w-0">
                          <span className="block font-semibold">{titleOf(ev.slug)}</span>
                          <span className="block text-sm text-white/80">{ev.days.length > 1 ? "Both days" : `${formatDay(ev.days[0])}, ${ev.time}`}</span>
                        </span>
                        <span className="mt-1.5 flex flex-wrap gap-x-2.5 text-sm sm:mt-0 sm:block sm:shrink-0 sm:text-right"><span className="block font-semibold">{ev.entry!.title && !form.fee ? "Free" : words.fee}</span><span className="block text-white/80">{status}</span></span>
                      </span>
                      <Emblem name={ev.emblem} colors={["#FFB347", "#FF7A2F", "#0F3D4A"]} className="hidden h-9 w-9 shrink-0 sm:block" />
                    </label>
                    <AnimatePresence initial={false}>
                      {draft && more && (
                        <motion.div className="overflow-hidden" initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}>
                          <div className="space-y-5 px-4 pb-5 pt-1 sm:px-5">
                            {form.intro && <p className="max-w-[60ch] whitespace-pre-line break-words leading-relaxed text-white/90">{form.intro}</p>}
                            {team && <Field label="Team name (optional)"><input className="field" maxLength={60} value={draft.name} onChange={(e) => edit(ev.slug, () => ({ name: e.target.value }))} /></Field>}
                            {draft.mates.map((m, i) => (
                              <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2.5">
                                {(["name", "register_no"] as const).map((k) => (
                                  <Field key={k} label={k === "name" ? (form.mates_max === 1 ? "Team mate" : `Member ${i + 2}`) : "Register number"}>
                                    <input className={`field ${k === "register_no" ? "uppercase" : ""}`} required minLength={k === "name" ? 2 : 3} maxLength={k === "name" ? 80 : 30} value={m[k]} onChange={(e) => edit(ev.slug, (d) => ({ mates: d.mates.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)) }))} />
                                  </Field>
                                ))}
                                {draft.mates.length > form.mates_min
                                  ? <button type="button" onClick={() => edit(ev.slug, (d) => ({ mates: d.mates.filter((_, j) => j !== i) }))} aria-label={`Remove member ${i + 2}`} className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/15"><Trash2 size={17} /></button>
                                  : <span />}
                              </div>
                            ))}
                            {draft.mates.length < form.mates_max && (
                              <button type="button" onClick={() => edit(ev.slug, (d) => ({ mates: [...d.mates, blank()] }))} className="btn btn-line !min-h-[42px]"><Plus size={16} /> Add a member</button>
                            )}
                            {note && <p className="text-sm text-white/80">{note}</p>}
                            {form.questions.map((q) => (
                              <QuestionField key={q.id} q={q} registerNo={me.register_no} driveKey={drive_key} value={draft.answers[q.id]} onChange={(v) => edit(ev.slug, (d) => ({ answers: { ...d.answers, [q.id]: v } }))} />
                            ))}
                            {form.cash_ok && form.fee > 0 && !waits(ev.slug) && (
                              <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-[0.9375rem]"><input type="checkbox" className="h-5 w-5 shrink-0 accent-[#FF7A2F]" checked={draft.cash} onChange={(e) => edit(ev.slug, () => ({ cash: e.target.checked }))} /> {team ? "We'll" : "I'll"} pay the ₹{form.fee} in cash at the door</label>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
            <p className="mt-4 text-[0.9375rem] text-white/80">Visiting Startup Valley needs no ticking. Just walk in on either day.</p>
          </fieldset>

          {upi > 0 && (
            <fieldset className="mt-12">
              <legend className="display text-xl">Pay ₹{upi}</legend>
              {upi_id ? (
                <>
                  <p className="mt-2 max-w-[56ch] text-white/85">Send ₹{upi} by UPI to <strong className="select-all break-all text-gold">{upi_id}</strong>, then type the UTR number from your payment app below.</p>
                  <a href={`upi://pay?pa=${encodeURIComponent(upi_id)}&pn=${encodeURIComponent(fest.name)}&am=${upi}&cu=INR`} className="btn btn-line mt-4 md:hidden">Open my UPI app</a>
                  <div className="mt-5 max-w-[340px]"><Field label="UTR number" hint="Usually 12 digits, on the payment receipt"><input className="field" required inputMode="numeric" pattern="[A-Za-z0-9 ]{8,24}" title="The reference number from your payment receipt" value={utr} onChange={(e) => setUtr(e.target.value)} /></Field></div>
                </>
              ) : (
                <p className="mt-2 max-w-[56ch] text-white/85">The UPI ID isn't up yet, so there's nothing to pay right now. Your registration is saved with the fee marked as pending.</p>
              )}
            </fieldset>
          )}

          <div aria-live="assertive">{error && <p className="mt-8 rounded-[12px] bg-white px-5 py-4 font-medium text-[#A81E16]">{error}</p>}</div>
          <button type="submit" disabled={!registrationReady || sending} className="btn btn-flame mt-8 w-full disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:px-9">
            {sending ? "Lighting it up…" : !registrationReady ? "Opens soon" : adding ? "Add to my pass" : "Get my Fest Pass"} <ArrowRight size={16} />
          </button>
        </form>
      )}
    </>,
    <FestPass name={adding ? (passId.toUpperCase() || "Your pass") : me.name} detail={detail} events={picked.map((event) => ({ event, waitlist: waits(event.slug) }))} />
  );
};

export default FestRegister;

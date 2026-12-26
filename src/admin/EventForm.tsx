import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { photoUrl } from "@/lib/eventsData";
import { sayError } from "./client";
import { deleteEvent, saveEvent, type Desk, type DeskEvent } from "./content";
import { uploadPhoto } from "./images";
import PhotosField from "./PhotosField";
import PictureField from "./PictureField";
import { Field, Panel, SaveBar, textButton } from "./ui";
import { useDraft } from "./useDraft";

type Wrong = Partial<Record<"title" | "date" | "description" | "link" | "banner", string>>;

const check = (e: DeskEvent): Wrong => ({
  ...(!e.title.trim() && { title: "Give the event a name." }),
  ...(!/^(19|20)\d\d-\d\d-\d\d$/.test(e.date) && { date: "Pick the day it happens." }),
  ...(!e.description.trim() && { description: "Write a few lines about the event." }),
  ...(e.link && !/^https?:\/\/[^\s"<>]+\.[^\s"<>]+$/i.test(e.link) && { link: "This doesn't look like a web address." }),
  ...(!e.banner && { banner: "Add the event's banner or poster." }),
});

const tidy = (e: DeskEvent): DeskEvent => ({
  ...e,
  title: e.title.trim(), time: e.time.trim(), category: e.category.trim(), guest: e.guest.trim(), description: e.description.trim(),
  highlights: e.highlights.map((h) => h.trim()).filter(Boolean),
  link: e.link.trim() && e.link.trim().replace(/^(?!https?:\/\/)/i, "https://"),
  photos: e.photos.map(({ src, caption }) => (caption?.trim() ? { src, caption: caption.trim() } : { src })),
});

/** Everything about one event. Whatever is typed is kept in this tab until it is saved. */
const EventForm = ({ saved, desk, onDone }: { saved: DeskEvent; desk: Desk; onDone: (note?: string) => Promise<void> }) => {
  const isNew = !saved.id;
  const { value: e, put, set, changed, restored, undo, forget } = useDraft(saved.id ?? "new", saved);
  const [wrong, setWrong] = useState<Wrong>({});
  const [uploads, setUploads] = useState(0), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const uploading = (on: boolean) => setUploads((n) => n + (on ? 1 : -1));
  const type = (part: Partial<DeskEvent>) => {
    put(part);
    setWrong((w) => (Object.keys(part).some((k) => k in w) ? Object.fromEntries(Object.entries(w).filter(([k]) => !(k in part))) : w));
  };
  const types = [...new Set(desk.events.map((x) => x.category).filter(Boolean))];

  const finish = async (job: Promise<void>, note: string) => {
    setBusy(true);
    setError("");
    try {
      await job;
      forget();
      await onDone(note);
    } catch (err) {
      setError(sayError(err));
      setBusy(false);
    }
  };
  const submit = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const form = ev.currentTarget, ready = tidy(e), problems = check(ready);
    setWrong(problems);
    if (Object.keys(problems).length) {
      setError("Some things are missing. They're marked in red.");
      return requestAnimationFrame(() => form.querySelector<HTMLElement>("[aria-invalid='true']")?.focus());
    }
    void finish(saveEvent(ready, desk.events.map((x) => x.slug)), `${ready.title} is saved${ready.hidden ? ", and hidden from the site" : ". It's on the site now"}.`);
  };
  const remove = () => {
    const onScreen = desk.pieces.home_banner?.link === `/events/${saved.slug}`;
    if (window.confirm(`Delete ${saved.title} and its photos? This can't be undone.${onScreen ? "\n\nThe home banner links to this event, so change that too." : ""}`)) void finish(deleteEvent(saved.id!), `${saved.title} is deleted.`);
  };

  return (
    <form onSubmit={submit} noValidate>
      <button type="button" className={textButton} onClick={() => void onDone()}><ArrowLeft size={16} aria-hidden="true" /> All events</button>
      <div className="mb-6 mt-1 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <h1 className="text-[clamp(1.6rem,3vw,2.1rem)] leading-tight">{isNew ? "Add an event" : saved.title}</h1>
        {!isNew && !saved.hidden && <Link to={`/events/${saved.slug}`} target="_blank" className={textButton}>See it on the site <ArrowUpRight size={15} aria-hidden="true" /></Link>}
      </div>
      {restored && changed && <p className="mb-4 rounded-[12px] bg-gold/30 px-4 py-2 text-[0.9375rem]">Your unsaved changes from before are still here. <button type="button" className={`${textButton} ml-1`} onClick={undo}>Start over</button></p>}

      <div className="space-y-4">
        <Panel title="Details">
          <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
            <Field label="Event name" error={wrong.title} className="sm:col-span-2"><input className="input" maxLength={140} value={e.title} onChange={(x) => type({ title: x.target.value })} /></Field>
            <Field label="Date" error={wrong.date} hint="It says “Upcoming” on the site until this day is over."><input className="input" type="date" value={e.date} onChange={(x) => type({ date: x.target.value })} /></Field>
            <Field label="Time" optional><input className="input" maxLength={80} placeholder="10:00 AM - 12:00 PM" value={e.time} onChange={(x) => type({ time: x.target.value })} /></Field>
            <Field label="Kind of event" optional><input className="input" maxLength={80} list="event-types" placeholder="Workshop, Hackathon, Talk…" value={e.category} onChange={(x) => type({ category: x.target.value })} /></Field>
            <datalist id="event-types">{types.map((t) => <option key={t} value={t} />)}</datalist>
            <Field label="Speaker or guest" optional><input className="input" maxLength={200} value={e.guest} onChange={(x) => type({ guest: x.target.value })} /></Field>
            <Field label="Website" optional error={wrong.link} hint="Adds a Visit Website button, for the event's own site or a sign-up form." className="sm:col-span-2"><input className="input" inputMode="url" autoComplete="off" spellCheck={false} placeholder="https://…" value={e.link} onChange={(x) => type({ link: x.target.value })} /></Field>
          </div>
        </Panel>

        <Panel title="Words">
          <div className="space-y-4">
            <Field label="Description" error={wrong.description}><textarea className="input min-h-[150px] leading-relaxed" maxLength={5000} value={e.description} onChange={(x) => type({ description: x.target.value })} /></Field>
            <Field label="Key highlights" optional hint="One on each line."><textarea className="input min-h-[120px] leading-relaxed" value={e.highlights.join("\n")} onChange={(x) => type({ highlights: x.target.value.split("\n") })} /></Field>
          </div>
        </Panel>

        <Panel title="Banner" text="The event's main picture. It shows on the home page, the events page and at the top of the event's own page.">
          <PictureField label="Add the banner" hint="A poster or a photo, any shape." error={wrong.banner} chosen={!!e.banner} upload={(f) => uploadPhoto(f, 1800)} onChange={(banner) => type({ banner })} onBusy={uploading}>
            <img src={photoUrl(e.banner)} alt="The event's banner" className="max-h-[320px] max-w-full rounded-[12px]" />
          </PictureField>
        </Panel>

        <Panel title="Gallery" text="Photos of the event, in the order they'll show. For an event that hasn't happened yet, come back and add them afterwards.">
          <PhotosField photos={e.photos} onChange={(f) => set((now) => ({ ...now, photos: f(now.photos) }))} onBusy={uploading} />
        </Panel>

        <Panel title="On the site">
          <label className="flex min-h-[44px] cursor-pointer items-center gap-3"><input type="checkbox" className="h-5 w-5 accent-[#B8420B]" checked={!e.hidden} onChange={(x) => type({ hidden: !x.target.checked })} /><span>Show this event to visitors</span></label>
          {!isNew && <button type="button" disabled={busy} onClick={remove} className={`${textButton} mt-2 text-[#A81E16]`}>Delete this event</button>}
        </Panel>
      </div>

      <SaveBar error={error} status={busy ? "" : uploads ? "Wait for the photos to finish." : changed ? "Not saved yet." : ""}>
        <button className="btn btn-flame disabled:bg-ink/10 disabled:text-ink/60" disabled={busy || uploads > 0 || (!changed && !isNew)}>{busy ? "Saving…" : isNew ? (e.hidden ? "Save event" : "Add to the site") : "Save changes"}</button>
        {changed && !isNew && <button type="button" className={textButton} disabled={busy} onClick={() => { undo(); setWrong({}); setError(""); }}>Undo changes</button>}
      </SaveBar>
    </form>
  );
};

export default EventForm;

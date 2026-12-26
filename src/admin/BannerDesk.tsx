import { useEffect, useRef, useState, type FormEvent } from "react";
import BannerWords from "@/components/events/BannerWords";
import { isStillUpcoming, longDate } from "@/lib/eventStyle";
import { photoUrl } from "@/lib/eventsData";
import { fest } from "@/lib/festData";
import { festBanner, type HomeBanner } from "@/lib/siteContent";
import { sayError } from "./client";
import { savePiece, type Desk } from "./content";
import { uploadBanner } from "./images";
import PictureField from "./PictureField";
import { Field, Panel, SaveBar, textButton } from "./ui";
import { useDraft } from "./useDraft";
import "@/components/events/events.css";

type Wrong = Partial<Record<keyof HomeBanner, string>>;
const WEB = "web";

/** The screen as it looks on a computer, scaled to fit. */
const Preview = ({ banner }: { banner: HomeBanner }) => {
  const box = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setK(e.contentRect.width / 640));
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className="max-w-[640px] overflow-hidden rounded-[14px] bg-ink text-white" style={{ height: 320 * k }}>
      {/* A picture of the banner: its button shouldn't lead away from the form. */}
      <div className="ev-face relative bg-cover bg-center" style={{ transform: `scale(${k})`, backgroundImage: `url("${photoUrl(banner.image)}")` }} ref={(el) => el?.setAttribute("inert", "")}>
        <div className="flex h-full flex-col items-start justify-center px-9"><div className="max-w-[260px]"><BannerWords banner={banner} /></div></div>
      </div>
    </div>
  );
};

/** The big screen in the home page's events section. */
const BannerDesk = ({ desk, onSaved }: { desk: Desk; onSaved: () => Promise<void> }) => {
  const custom = desk.pieces.home_banner;
  const [fallback] = useState(festBanner);
  const { value: b, put, changed, undo, forget } = useDraft<HomeBanner>("home_banner", custom ?? fallback);
  const [wrong, setWrong] = useState<Wrong>({});
  const [busy, setBusy] = useState(false), [uploading, setUploading] = useState(false), [error, setError] = useState(""), [note, setNote] = useState("");
  const shown = desk.events.filter((e) => !e.hidden);
  const pages = ["/fest", "/events", ...shown.map((e) => `/events/${e.slug}`)];
  const goesTo = b.link.startsWith("/") ? b.link : WEB;
  const type = (part: Partial<HomeBanner>) => { put(part); setWrong({}); setError(""); setNote(""); };

  const fill = async (slug: string) => {
    const e = shown.find((x) => x.slug === slug);
    if (!e) return;
    setUploading(true);
    setError("");
    try {
      const res = await fetch(photoUrl(e.banner), { cache: "reload" });
      if (!res.ok) throw new Error();
      const image = await uploadBanner(await res.blob());
      type({ image, label: isStillUpcoming(e) ? "Upcoming" : "Featured Event", title: e.title.slice(0, 60), accent: "", when: longDate(e.date), where: "", button: "Know More", link: `/events/${e.slug}` });
    } catch (err) { setError(sayError(err)); }
    setUploading(false);
  };
  const run = async (value: HomeBanner | null, done: string) => {
    setBusy(true);
    setError("");
    try {
      await savePiece("home_banner", value);
      forget();
      await onSaved();
      setNote(done);
    } catch (err) { setError(sayError(err)); }
    setBusy(false);
  };
  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    const ready = Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.trim()])) as unknown as HomeBanner;
    if (!ready.link.startsWith("/")) ready.link = ready.link.replace(/^(?!https?:\/\/)/i, "https://");
    const problems: Wrong = {
      ...(!ready.title && { title: "The banner needs a title." }),
      ...(!ready.button && { button: "Say what the button does." }),
      ...(ready.link.startsWith("/") ? !pages.includes(ready.link) && { link: "That event isn't on the site any more. Pick another page." } : !/^https?:\/\/[^\s"<>]+\.[^\s"<>]+$/i.test(ready.link) && { link: "Paste the full web address." }),
    };
    setWrong(problems);
    if (!Object.keys(problems).length) void run(ready, "Saved. It's on the home page now.");
  };

  return (
    <form onSubmit={submit} noValidate>
      <h1 className="text-[clamp(1.6rem,3vw,2.1rem)] leading-tight">Home banner</h1>
      <p className="mb-6 mt-2 max-w-[60ch] leading-relaxed text-steel">The big screen in the home page's events section. Use it for whatever matters most right now.</p>
      <div className="space-y-4">
        <Panel title="How it will look">
          <Preview banner={b} />
          <div className="mt-4 grid gap-x-5 gap-y-4 sm:grid-cols-2">
            <Field label="Fill it in from an event" hint="Takes the event's banner, name and date. You can change anything after.">
              <select className="input" value="" disabled={uploading} onChange={(e) => void fill(e.target.value)}>
                <option value="">{uploading ? "Preparing the picture…" : "Choose an event…"}</option>
                {shown.map((e) => <option key={e.slug} value={e.slug}>{e.title}</option>)}
              </select>
            </Field>
            <div className="sm:pt-[1.6rem]"><PictureField label="Add a picture" hint="A wide picture fills the screen. A poster stands on the right." chosen={!!b.image} upload={uploadBanner} onChange={(image) => type({ image })} onBusy={setUploading} /></div>
          </div>
        </Panel>
        <Panel title="Words">
          <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
            <Field label="Title" error={wrong.title}><input className="input" maxLength={60} value={b.title} onChange={(e) => type({ title: e.target.value })} /></Field>
            <Field label="Second line, in orange" optional><input className="input" maxLength={24} value={b.accent} onChange={(e) => type({ accent: e.target.value })} /></Field>
            <Field label="When" optional><input className="input" maxLength={50} value={b.when} onChange={(e) => type({ when: e.target.value })} /></Field>
            <Field label="Where" optional><input className="input" maxLength={60} value={b.where} onChange={(e) => type({ where: e.target.value })} /></Field>
            <Field label="Small tag at the top" optional><input className="input" maxLength={26} value={b.label} onChange={(e) => type({ label: e.target.value })} /></Field>
            <Field label="Button" error={wrong.button}><input className="input" maxLength={24} value={b.button} onChange={(e) => type({ button: e.target.value })} /></Field>
            <Field label="Opens" error={goesTo !== WEB ? wrong.link : undefined}>
              <select className="input" value={goesTo} onChange={(e) => type({ link: e.target.value === WEB ? "" : e.target.value })}>
                <option value="/fest">{fest.name} page</option>
                <option value="/events">All events</option>
                {shown.map((e) => <option key={e.slug} value={`/events/${e.slug}`}>{e.title}</option>)}
                {goesTo !== WEB && !pages.includes(goesTo) && <option value={goesTo}>A page that's gone</option>}
                <option value={WEB}>Another website</option>
              </select>
            </Field>
            {goesTo === WEB && <Field label="Web address" error={wrong.link}><input className="input" inputMode="url" autoComplete="off" spellCheck={false} placeholder="https://…" value={b.link} onChange={(e) => type({ link: e.target.value.replace(/^\/+/, "") })} /></Field>}
          </div>
          {custom && <button type="button" className={`${textButton} mt-4`} disabled={busy} onClick={() => window.confirm(`Put the original ${fest.name} banner back?`) && void run(null, `The ${fest.name} banner is back.`)}>Put the {fest.name} banner back</button>}
        </Panel>
      </div>
      <SaveBar error={error || (Object.keys(wrong).length ? "Check the parts marked in red." : "")} status={uploading ? "Preparing the picture…" : changed ? "Not saved yet." : note}>
        <button className="btn btn-flame disabled:bg-ink/10 disabled:text-ink/60" disabled={busy || uploading || !changed}>{busy ? "Saving…" : "Save banner"}</button>
        {changed && <button type="button" className={textButton} disabled={busy} onClick={() => { undo(); setWrong({}); setError(""); }}>Undo changes</button>}
      </SaveBar>
    </form>
  );
};

export default BannerDesk;

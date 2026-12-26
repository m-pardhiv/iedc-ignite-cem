import { useState } from "react";
import { Check } from "lucide-react";
import { photoUrl, type SitePhoto } from "@/lib/eventsData";
import { fest } from "@/lib/festData";
import { sayError } from "./client";
import { savePiece, type Desk } from "./content";
import PhotosField from "./PhotosField";
import { Panel, textButton } from "./ui";
import { useDraft } from "./useDraft";

const none: SitePhoto[] = [];

/** Photos already on the site, to pick from. */
const Picker = ({ desk, chosen, onToggle }: { desk: Desk; chosen: SitePhoto[]; onToggle: (p: SitePhoto) => void }) => {
  const sets = [{ title: fest.name, photos: desk.pieces.fest_gallery ?? none }, ...desk.events.filter((e) => !e.hidden)].filter((s) => s.photos.length);
  return (
    <div className="mt-4 max-h-[440px] space-y-5 overflow-y-auto rounded-[12px] bg-mist p-4" data-lenis-prevent>
      {sets.map((s) => (
        <div key={s.title}>
          <h3 className="text-base">{s.title}</h3>
          <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
            {s.photos.map((p, i) => {
              const on = chosen.some((c) => c.src === p.src);
              return (
                <li key={p.src}>
                  <button type="button" aria-pressed={on} aria-label={`${s.title}, photo ${i + 1}`} onClick={() => onToggle({ src: p.src, caption: s.title })} className={`relative block aspect-square w-full overflow-hidden rounded-[10px] ${on ? "outline outline-[3px] outline-[#B8420B]" : ""}`}>
                    <img src={photoUrl(p.src)} alt="" loading="lazy" className="h-full w-full object-cover" />
                    {on && <span className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-[#B8420B] text-white"><Check size={16} aria-hidden="true" /></span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
};

const Gallery = ({ name, title, text, desk, picks, onSaved }: {
  name: "home_gallery" | "fest_gallery"; title: string; text: string; desk: Desk; picks?: boolean; onSaved: () => Promise<void>;
}) => {
  const { value: photos, set, changed, undo, forget } = useDraft<SitePhoto[]>(name, desk.pieces[name] ?? none);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false), [uploading, setUploading] = useState(false), [error, setError] = useState(""), [saved, setSaved] = useState(false);
  const change = (f: (now: SitePhoto[]) => SitePhoto[]) => { setSaved(false); setError(""); set(f); };
  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await savePiece(name, photos.map(({ src, caption }) => (caption?.trim() ? { src, caption: caption.trim() } : { src })));
      forget();
      await onSaved();
      setSaved(true);
    } catch (err) { setError(sayError(err)); }
    setBusy(false);
  };
  return (
    <Panel title={title} text={text}>
      <PhotosField photos={photos} onChange={change} onBusy={setUploading} captionHint={picks ? "Name under the photo" : undefined} />
      {picks && <button type="button" className={`${textButton} mt-2`} aria-expanded={picking} onClick={() => setPicking(!picking)}>{picking ? "Close the event photos" : "Pick from event photos"}</button>}
      {picking && <Picker desk={desk} chosen={photos} onToggle={(p) => change((now) => (now.some((x) => x.src === p.src) ? now.filter((x) => x.src !== p.src) : [...now, p]))} />}
      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-ink/15 pt-4">
        <button type="button" className="btn btn-flame disabled:bg-ink/10 disabled:text-ink/60" disabled={busy || uploading || !changed} onClick={() => void save()}>{busy ? "Saving…" : "Save gallery"}</button>
        {changed && <button type="button" className={textButton} disabled={busy || uploading} onClick={() => { undo(); setError(""); }}>Undo changes</button>}
        <p role={error ? "alert" : "status"} className={`text-sm ${error ? "font-semibold text-[#A81E16]" : "text-steel"}`}>{error || (changed ? "Not saved yet." : saved ? "Saved. It's on the site now." : "")}</p>
      </div>
    </Panel>
  );
};

/** The galleries that don't belong to one event. */
const GalleriesDesk = ({ desk, onSaved }: { desk: Desk; onSaved: () => Promise<void> }) => (
  <>
    <h1 className="text-[clamp(1.6rem,3vw,2.1rem)] leading-tight">Galleries</h1>
    <p className="mb-6 mt-2 max-w-[60ch] leading-relaxed text-steel">An event's own photos are added on that event. These two are separate.</p>
    <div className="space-y-4">
      <Gallery name="home_gallery" title="Home page gallery" text="The handful of best photos on the home page, also shown as Highlights on the gallery page. Upright photos look best." desk={desk} picks onSaved={onSaved} />
      <Gallery name="fest_gallery" title={`${fest.name} photos`} text="These show on the fest page and in the gallery as soon as there are some." desk={desk} onSaved={onSaved} />
    </div>
  </>
);

export default GalleriesDesk;

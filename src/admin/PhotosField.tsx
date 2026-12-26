import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, X } from "lucide-react";
import { photoUrl, type SitePhoto } from "@/lib/eventsData";
import { inTurn, PhotoProblem, uploadPhoto } from "./images";
import { sayError } from "./client";

interface Props {
  photos: SitePhoto[];
  onChange: (change: (now: SitePhoto[]) => SitePhoto[]) => void;
  onBusy: (busy: boolean) => void;
  /** What a photo without a caption is called. */
  captionHint?: string;
}

const tool = "grid h-9 w-9 place-items-center rounded-full bg-ink/80 text-white transition-colors hover:bg-ink disabled:opacity-35";

/** A gallery being put together: add photos, put them in order, caption them, take them out. */
const PhotosField = ({ photos, onChange, onBusy, captionHint = "Caption (optional)" }: Props) => {
  const input = useRef<HTMLInputElement>(null);
  const [work, setWork] = useState({ left: 0, of: 0 });
  const [problems, setProblems] = useState<string[]>([]);
  const [held, setHeld] = useState<number | null>(null), [over, setOver] = useState(false);

  const add = async (files: File[]) => {
    const pictures = files.filter((f) => f.type.startsWith("image/") || /\.hei[cf]$/i.test(f.name));
    if (!pictures.length || work.left) return;
    setProblems([]);
    setWork({ left: pictures.length, of: pictures.length });
    onBusy(true);
    const step = () => setWork((w) => ({ ...w, left: w.left - 1 }));
    await inTurn(pictures, (f) => uploadPhoto(f),
      (src) => { onChange((now) => [...now, { src }]); step(); },
      (f, err) => { setProblems((p) => [...p, err instanceof PhotoProblem ? `${f.name} ${err.message}` : `${f.name} wasn't added. ${sayError(err)}`]); step(); });
    setWork({ left: 0, of: 0 });
    onBusy(false);
  };
  const move = (from: number, to: number) => onChange((now) => {
    if (to < 0 || to >= now.length) return now;
    const next = [...now];
    next.splice(to, 0, ...next.splice(from, 1));
    return next;
  });

  return (
    <div
      onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setOver(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }}
      onDrop={(e) => { if (!e.dataTransfer.files.length) return; e.preventDefault(); setOver(false); void add([...e.dataTransfer.files]); }}
    >
      <input ref={input} type="file" accept="image/*,.heic,.heif" multiple className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => { void add([...(e.target.files ?? [])]); e.target.value = ""; }} />
      <button type="button" disabled={work.left > 0} onClick={() => input.current?.click()} className={`flex min-h-[92px] w-full items-center justify-center gap-3 rounded-[12px] border-2 border-dashed px-5 text-left transition-colors ${over ? "border-flame bg-flame/10" : "border-ink/25 hover:border-ink/50"}`}>
        <ImagePlus size={22} className="shrink-0" aria-hidden="true" />
        <span role="status">{work.of ? <span className="font-semibold">Adding photo {work.of - work.left + 1 > work.of ? work.of : work.of - work.left + 1} of {work.of}…</span> : <><span className="block font-semibold">Add photos</span><span className="block text-sm text-steel">Choose several at once, or drop them here</span></>}</span>
      </button>
      {problems.length > 0 && <ul role="alert" className="mt-3 space-y-1 text-sm font-semibold text-[#A81E16]">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}

      {photos.length > 0 && (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {photos.map((p, i) => (
            <li
              key={p.src}
              className={`overflow-hidden rounded-[12px] bg-mist transition-opacity ${held === i ? "opacity-40" : ""}`}
              onDragOver={(e) => { if (held !== null) e.preventDefault(); }}
              onDragEnter={() => { if (held !== null && held !== i) { move(held, i); setHeld(i); } }}
            >
              <div className="relative aspect-[4/3] cursor-grab" draggable onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; setHeld(i); }} onDragEnd={() => setHeld(null)}>
                <img src={photoUrl(p.src)} alt={p.caption || `Photo ${i + 1}`} loading="lazy" draggable={false} className="h-full w-full object-cover" />
                <button type="button" className={`${tool} absolute right-1.5 top-1.5`} aria-label={`Remove photo ${i + 1}`} onClick={() => onChange((now) => now.filter((x) => x.src !== p.src))}><X size={17} /></button>
                <div className="absolute bottom-1.5 left-1.5 flex gap-1.5">
                  <button type="button" className={tool} disabled={i === 0} aria-label={`Move photo ${i + 1} earlier`} onClick={() => move(i, i - 1)}><ArrowLeft size={17} /></button>
                  <button type="button" className={tool} disabled={i === photos.length - 1} aria-label={`Move photo ${i + 1} later`} onClick={() => move(i, i + 1)}><ArrowRight size={17} /></button>
                </div>
              </div>
              <input
                className="min-h-[44px] w-full bg-transparent px-3 text-sm outline-none placeholder:text-steel focus-visible:bg-white" placeholder={captionHint} aria-label={`Caption for photo ${i + 1}`} maxLength={120}
                value={p.caption ?? ""} onChange={(e) => { const caption = e.target.value; onChange((now) => now.map((x) => (x.src === p.src ? { ...x, caption } : x))); }}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default PhotosField;

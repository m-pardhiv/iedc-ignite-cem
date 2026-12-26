import { useRef, useState, type ReactNode } from "react";
import { ImagePlus } from "lucide-react";
import { sayError } from "./client";
import { PhotoProblem } from "./images";

/** One picture: choose it, see it, swap it. */
const PictureField = ({ label, hint, error, chosen, upload, onChange, onBusy, children }: {
  label: string; hint: string; error?: string; chosen: boolean;
  upload: (file: File) => Promise<string>; onChange: (src: string) => void; onBusy: (busy: boolean) => void;
  /** The picture as it will look. */
  children?: ReactNode;
}) => {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false), [problem, setProblem] = useState("");
  const take = async (file?: File) => {
    if (!file || busy) return;
    setProblem("");
    setBusy(true);
    onBusy(true);
    try { onChange(await upload(file)); } catch (err) { setProblem(err instanceof PhotoProblem ? `That picture ${err.message}` : sayError(err)); }
    setBusy(false);
    onBusy(false);
  };
  const wrong = problem || error;
  return (
    <div onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) e.preventDefault(); }} onDrop={(e) => { if (e.dataTransfer.files.length) { e.preventDefault(); void take(e.dataTransfer.files[0]); } }}>
      <input ref={input} type="file" accept="image/*,.heic,.heif" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ""; }} />
      {chosen && children}
      <button type="button" disabled={busy} aria-invalid={!!wrong} onClick={() => input.current?.click()} className={chosen ? "btn btn-line-dark mt-3 !text-sm" : `flex min-h-[132px] w-full items-center justify-center gap-3 rounded-[12px] border-2 border-dashed px-5 text-left transition-colors hover:border-ink/50 ${wrong ? "border-[#A81E16]" : "border-ink/25"}`}>
        <ImagePlus size={chosen ? 16 : 22} className="shrink-0" aria-hidden="true" />
        <span className="font-semibold" role="status">{busy ? "Adding the picture…" : chosen ? "Change picture" : label}</span>
      </button>
      <p role={wrong ? "alert" : undefined} className={`mt-2 text-sm leading-snug ${wrong ? "font-semibold text-[#A81E16]" : "text-steel"}`}>{wrong || hint}</p>
    </div>
  );
};

export default PictureField;

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, FolderUp, RotateCw } from "lucide-react";
import { fileFor, filesIn, folderId } from "@/lib/drive";
import type { Answer, Question } from "@/lib/festRegistration";

interface Props {
  q: Question;
  value: Answer | undefined;
  onChange: (value: Answer) => void;
  /** For the file name students are asked to use. */
  registerNo: string;
  driveKey: string;
}

const option = "flex min-h-[46px] cursor-pointer items-center gap-3 rounded-[10px] bg-white/[0.06] px-4 py-2.5 transition-colors hover:bg-white/[0.12] has-[:checked]:bg-white/[0.16] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-flame";
const tick = "h-5 w-5 shrink-0 accent-[#FF7A2F] focus-visible:outline-none";

/** Sends the student to the coordinator's own Drive folder, then looks for their file there. */
const DriveUpload = ({ q, value, onChange, registerNo, driveKey }: Props) => {
  const folder = folderId(q.link ?? ""), number = registerNo.trim().toUpperCase();
  const canLook = !!folder && !!driveKey && number.length >= 3;
  const [look, setLook] = useState<"idle" | "looking" | "missing" | "failed" | { name: string }>("idle");
  const opened = useRef(false), change = useRef(onChange);
  change.current = onChange;

  const check = useCallback(async () => {
    if (!canLook) return;
    setLook("looking");
    try {
      const name = fileFor(await filesIn(folder!, driveKey), number);
      setLook(name ? { name } : "missing");
      if (name) change.current("yes");
    } catch {
      setLook("failed");
    }
  }, [canLook, folder, driveKey, number]);

  // Back from the Drive tab: look straight away.
  useEffect(() => {
    const back = () => { if (opened.current && document.visibilityState === "visible") void check(); };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [check]);

  const found = typeof look === "object";
  return (
    <div className="rounded-[12px] border border-dashed border-white/30 p-4">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <a href={q.link} target="_blank" rel="noopener noreferrer" onClick={() => { opened.current = true; }} className="btn btn-flame"><FolderUp size={18} /> {folder ? "Upload to Google Drive" : "Open the upload form"}</a>
        {folder && <p className="min-w-[200px] flex-1 text-sm leading-relaxed text-white/85">Start the file name with your register number{number ? <>: <strong className="select-all break-all text-gold">{number}</strong></> : "."}</p>}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-5 gap-y-1">
        <label className="flex min-h-[44px] cursor-pointer items-center gap-3 font-medium">
          <input type="checkbox" className={tick} required={q.required} checked={value === "yes"} onChange={(e) => onChange(e.target.checked ? "yes" : "")} /> I've uploaded my file
        </label>
        {canLook && !found && (
          <button type="button" onClick={check} disabled={look === "looking"} className="inline-flex min-h-[44px] items-center gap-2 rounded px-1 text-sm font-semibold underline-offset-4 hover:underline disabled:opacity-70">
            <RotateCw size={15} className={look === "looking" ? "animate-spin motion-reduce:animate-none" : ""} /> {look === "looking" ? "Looking…" : "Check the folder"}
          </button>
        )}
      </div>
      <p role="status" className="text-sm leading-relaxed">
        {found && <span className="flex items-center gap-2 pt-1 font-semibold text-gold"><Check size={16} className="shrink-0" /> <span className="min-w-0 break-words">Found it: {look.name}</span></span>}
        {look === "missing" && "Your file isn't there yet. It can take a minute to show up. Check that its name starts with your register number."}
        {look === "failed" && "We couldn't look inside the folder. If your upload finished, tick the box and carry on."}
      </p>
    </div>
  );
};

/** One of the coordinator's questions, on the dark registration form. */
const QuestionField = (props: Props) => {
  const { q, value, onChange } = props;
  const first = useRef<HTMLInputElement>(null);
  const picked = Array.isArray(value) ? value : [];
  // Browsers can't require "at least one of these" by themselves.
  useEffect(() => { first.current?.setCustomValidity(q.type === "many" && q.required && !picked.length ? "Choose at least one" : ""); });

  const title = <>{q.label || "Untitled question"}{q.required ? <span className="text-gold" aria-hidden="true"> *</span> : <span className="font-normal text-white/70"> (optional)</span>}</>;
  const help = q.help && <span className="mb-2 block text-sm leading-relaxed text-white/75">{q.help}</span>;
  const text = typeof value === "string" ? value : "";
  const input = { className: "field", required: q.required, value: text, onChange: (e: { target: { value: string } }) => onChange(e.target.value) };

  if (q.type === "one" || q.type === "many" || q.type === "drive")
    return (
      <fieldset className="min-w-0">
        <legend className="mb-1.5 text-sm font-medium text-white/90">{title}</legend>
        {help}
        {q.type === "drive" ? <DriveUpload {...props} /> : (
          <div className="grid gap-2 sm:grid-cols-2">
            {(q.options ?? []).map((o, i) => (
              <label key={`${i}${o}`} className={option}>
                {q.type === "one"
                  ? <input type="radio" name={q.id} className={tick} required={q.required} checked={value === o} onChange={() => onChange(o)} />
                  : <input ref={i === 0 ? first : undefined} type="checkbox" className={tick} checked={picked.includes(o)} onChange={(e) => onChange(e.target.checked ? [...picked, o] : picked.filter((x) => x !== o))} />}
                <span className="min-w-0 break-words">{o || `Option ${i + 1}`}</span>
              </label>
            ))}
          </div>
        )}
        {q.type === "one" && !q.required && text && <button type="button" onClick={() => onChange("")} className="mt-1 min-h-[40px] rounded px-1 text-sm text-white/80 underline underline-offset-4">Clear choice</button>}
      </fieldset>
    );
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-white/90">{title}</span>
      {help}
      {q.type === "long" ? <textarea {...input} rows={4} maxLength={3000} />
        : q.type === "list" ? (
          <select {...input}>
            <option value="">Choose one</option>
            {(q.options ?? []).map((o, i) => <option key={`${i}${o}`} value={o}>{o || `Option ${i + 1}`}</option>)}
          </select>
        ) : <input {...input} type={q.type === "short" ? "text" : q.type} maxLength={q.type === "short" ? 300 : undefined} {...(q.type === "number" && { step: "any", inputMode: "decimal" as const })} />}
    </label>
  );
};

export default QuestionField;

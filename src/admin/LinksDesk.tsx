import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { festEvents, type FestEvent } from "@/lib/festData";
import { loadLinks, readLink, useFormLinks } from "@/lib/festLinks";
import { ask, sayError, supabase } from "./client";

/** One event and the form its Register button opens. */
const LinkRow = ({ event, saved }: { event: FestEvent; saved: string }) => {
  const [text, setText] = useState(saved);
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [done, setDone] = useState(false);
  const changed = text.trim() !== saved, id = `link-${event.slug}`;
  const save = async (value: string) => {
    const read = readLink(value);
    if ("problem" in read) return setError(read.problem);
    setBusy(true);
    setError("");
    try {
      await ask(supabase.rpc("fest_save_link", { ev: event.slug, link: read.url }));
      setText(read.url);
      await loadLinks();
      setDone(true);
    } catch (err) { setError(sayError(err)); }
    setBusy(false);
  };
  return (
    <li className="rounded-[14px] bg-white p-5 sm:p-6">
      <form onSubmit={(e) => { e.preventDefault(); void save(text); }}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <label htmlFor={id} className="display text-lg">{event.title}</label>
          <span className={`text-sm font-semibold ${saved ? "text-[#17683F]" : "text-steel"}`}>{saved ? "Register button is showing" : "No Register button yet"}</span>
        </div>
        <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
          <input
            id={id} className="input" type="text" inputMode="url" autoComplete="off" spellCheck={false} placeholder="https://forms.gle/…"
            value={text} aria-invalid={!!error} aria-describedby={`${id}-note`}
            onChange={(e) => { setText(e.target.value); setError(""); setDone(false); }}
          />
          <button className="btn btn-flame shrink-0 disabled:bg-ink/10 disabled:text-ink/60" disabled={busy || !changed}>{busy ? "Saving…" : "Save"}</button>
        </div>
        <p id={`${id}-note`} role={error ? "alert" : "status"} className={`text-sm ${error ? "mt-2 font-semibold text-[#A81E16]" : done && !changed ? "mt-2 text-steel" : ""}`}>
          {error || (done && !changed ? (saved ? "Saved. It's on the site now." : "Removed from the site.") : "")}
        </p>
      </form>
      {saved && (
        <div className="mt-1 flex gap-5 text-[0.9375rem] font-semibold">
          <a href={saved} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center gap-1 underline underline-offset-4">Open the form <ArrowUpRight size={15} aria-hidden="true" /></a>
          <button className="min-h-[44px] underline underline-offset-4" disabled={busy} onClick={() => window.confirm(`Remove the Register button for ${event.title}?`) && void save("")}>Remove link</button>
        </div>
      )}
    </li>
  );
};

/** Where the admin puts each fest event's Google Form. */
const LinksDesk = () => {
  const { links, state } = useFormLinks();
  return (
    <>
      <h1 className="text-[clamp(1.6rem,3vw,2.1rem)] leading-tight">Registration links</h1>
      <p className="mt-2 max-w-[60ch] leading-relaxed text-steel">Paste the Google Form for each of the fest's events. Its Register button on the fest page opens that form. An event without a link says registration opens soon.</p>
      {state === "ready" ? (
        <ul className="mt-6 space-y-3.5">{festEvents.map((e) => <LinkRow key={e.slug} event={e} saved={links[e.slug] ?? ""} />)}</ul>
      ) : (
        <p role="status" className="mt-8 text-steel">{state === "loading" ? "Loading the links…" : <>The links didn't load. <button className="ml-1 min-h-[44px] font-semibold underline underline-offset-4" onClick={() => void loadLinks()}>Try again</button></>}</p>
      )}
    </>
  );
};

export default LinksDesk;

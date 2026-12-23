import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, Download, ExternalLink, RotateCw, Trash2 } from "lucide-react";
import { fileFor, filesIn, folderId } from "@/lib/drive";
import type { EventForm } from "@/lib/festRegistration";
import { downloadCsv, sayError, staff, when, type Response } from "@/lib/festStaff";

const FEE = { none: "", pending: "Not paid yet", utr_entered: "UTR to check", verified: "Paid" };
const flat = (v: string | string[]) => (Array.isArray(v) ? v.join(", ") : v);
const Chip = ({ tone, children }: { tone: string; children: React.ReactNode }) => <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>{children}</span>;

/** Everyone who registered for one event, with their answers. */
const Responses = ({ slug, form, driveKey }: { slug: string; form: EventForm; driveKey: string }) => {
  const [rows, setRows] = useState<Response[] | null>(null);
  const [files, setFiles] = useState<Record<string, string[] | null>>({});
  const [open, setOpen] = useState("");
  const [find, setFind] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setBusy(true);
    setError("");
    try { setRows(await staff.responses(slug)); } catch (err) { setError(sayError(err)); }
    setBusy(false);
  }, [slug]);
  useEffect(() => { void load(); }, [load]);

  // One look inside each Drive folder tells who has really uploaded.
  const folders = useMemo(() => form.questions.flatMap((q) => { const id = q.type === "drive" && folderId(q.link ?? ""); return id ? [[q.id, id]] : []; }), [form]);
  useEffect(() => {
    if (!driveKey || !rows) return;
    folders.forEach(([q, id]) => filesIn(id, driveKey).then((f) => setFiles((all) => ({ ...all, [q]: f })), () => setFiles((all) => ({ ...all, [q]: null }))));
  }, [folders, driveKey, rows]);
  /** "" when the folder wasn't checked. */
  const uploaded = (q: string, r: Response) => { const list = files[q]; return list ? fileFor(list, r.register_no) ?? false : ""; };
  const driveText = (q: string, r: Response, said: boolean) => { const u = uploaded(q, r); return u ? `In the folder: ${u}` : u === false ? `Not in the folder${said ? ", though they ticked it" : ""}` : said ? "Says it's uploaded" : ""; };

  const act = async (job: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try { await job(); await load(); } catch (err) { setError(sayError(err)); setBusy(false); }
  };

  if (!rows) return <p role="status" className="py-10 text-steel">{error || "Loading responses…"}</p>;

  const needle = find.trim().toLowerCase();
  const shown = rows.filter((r) => !needle || [r.name, r.register_no, r.pass_id, r.phone, r.team_name, r.utr, ...r.mates.flatMap((m) => [m.name, m.register_no])].some((v) => v?.toLowerCase().includes(needle)));
  const confirmed = rows.filter((r) => r.status === "confirmed").length, waiting = rows.length - confirmed;
  // Questions asked now, then any since removed that still have answers.
  const asked = new Map([...form.questions.map((q) => [q.id, q.label] as const), ...rows.flatMap((r) => r.answers.map((a) => [a.id, a.label] as const))].reverse());
  const order = [...new Set([...form.questions.map((q) => q.id), ...rows.flatMap((r) => r.answers.map((a) => a.id))])];
  const isDrive = (id: string) => form.questions.some((q) => q.id === id && q.type === "drive");
  const answer = (r: Response, id: string) => { const a = r.answers.find((x) => x.id === id); return isDrive(id) ? driveText(id, r, !!a) : a ? (a.type === "drive" ? "Says it's uploaded" : flat(a.value)) : ""; };

  const csv = () => downloadCsv(`${slug}-registrations`, [
    ["Registered", "Status", "Pass ID", "Name", "Register number", "Year", "Branch", "Phone", "Email", "Team name", "Team mates", "Fee", "Payment", "UTR", ...order.map((id) => asked.get(id)!)],
    ...rows.map((r) => [when(r.at), r.status === "waitlist" ? "Waitlist" : "Registered", r.pass_id, r.name, r.register_no, r.year, r.branch, r.phone, r.email, r.team_name ?? "", r.mates.map((m) => `${m.name} (${m.register_no})`).join(", "), r.fee, `${FEE[r.fee_status]}${r.cash ? " (cash)" : ""}`, r.utr ?? "", ...order.map((id) => answer(r, id))]),
  ]);

  return (
    <div className="pb-16">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-semibold" role="status">{rows.length ? `${confirmed} registered${waiting ? `, ${waiting} on the waitlist` : ""}` : "Nobody has registered yet"}</p>
        <div className="flex gap-2">
          <button className="btn btn-line-dark" onClick={load} disabled={busy}><RotateCw size={16} className={busy ? "animate-spin motion-reduce:animate-none" : ""} /> Refresh</button>
          <button className="btn btn-ink disabled:opacity-50" onClick={csv} disabled={!rows.length}><Download size={16} /> Download</button>
        </div>
      </div>
      {error && <p role="alert" className="mt-3 font-semibold text-[#A81E16]">{error}</p>}
      {rows.length > 5 && <input className="input mt-4 max-w-[420px]" type="search" placeholder="Find a name, register number or UTR" aria-label="Find a registration" value={find} onChange={(e) => setFind(e.target.value)} />}

      <ul className="mt-5 space-y-2">
        {shown.map((r) => {
          const on = open === r.id;
          return (
            <li key={r.id} className="rounded-[14px] bg-white">
              <button onClick={() => setOpen(on ? "" : r.id)} aria-expanded={on} className="flex w-full items-center gap-4 rounded-[14px] px-5 py-3.5 text-left">
                <span className="min-w-0 flex-1">
                  <span className="block break-words font-semibold">{r.name}{r.team_name && <span className="font-medium text-steel"> · {r.team_name}</span>}</span>
                  <span className="block text-sm text-steel">{r.register_no}, {when(r.at)}</span>
                </span>
                <span className="flex flex-wrap justify-end gap-1.5">
                  {r.status === "waitlist" && <Chip tone="bg-gold text-ink">Waitlist</Chip>}
                  {FEE[r.fee_status] && <Chip tone={r.fee_status === "verified" ? "bg-[#D5EBDF] text-[#14523A]" : "bg-ink/10"}>{FEE[r.fee_status]}</Chip>}
                </span>
                <ChevronDown size={18} className={`shrink-0 transition-transform duration-300 ${on ? "rotate-180" : ""}`} aria-hidden="true" />
              </button>
              {on && (
                <div className="border-t border-ink/15 px-5 pb-5 pt-4">
                  <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
                    {([
                      ["Pass ID", r.pass_id],
                      ["Year and branch", `Year ${r.year}, ${r.branch}`],
                      ["Phone", <a key="p" className="underline underline-offset-4" href={`tel:+91${r.phone}`}>{r.phone}</a>],
                      ["Email", <a key="e" className="break-all underline underline-offset-4" href={`mailto:${r.email}`}>{r.email}</a>],
                      ...(r.mates.length ? [["Team mates", r.mates.map((m) => `${m.name} (${m.register_no})`).join(", ")]] : []),
                      ...(r.fee ? [["Fee", `₹${r.fee}${r.cash ? ", paying in cash" : r.utr ? `, UTR ${r.utr}` : ""}`]] : []),
                      ...order.flatMap((id) => { const a = answer(r, id); return a ? [[asked.get(id)!, a]] : []; }),
                    ] as [string, React.ReactNode][]).map(([k, v], i) => (
                      <div key={i} className="min-w-0"><dt className="text-sm text-steel">{k}</dt><dd className="mt-0.5 whitespace-pre-line break-words font-semibold">{v}</dd></div>
                    ))}
                  </dl>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {r.status === "waitlist" && <button className="btn btn-ink" disabled={busy} onClick={() => act(() => staff.updateEntry(r.id, { status: "confirmed" }))}>Move off the waitlist</button>}
                    {r.fee > 0 && r.status === "confirmed" && <button className="btn btn-line-dark" disabled={busy} onClick={() => act(() => staff.updateEntry(r.id, { paid: r.fee_status !== "verified" }))}>{r.fee_status === "verified" ? "Mark as not paid" : "Mark as paid"}</button>}
                    {form.questions.filter((q) => q.type === "drive").map((q) => <a key={q.id} href={q.link} target="_blank" rel="noopener noreferrer" className="btn btn-line-dark">{folderId(q.link ?? "") ? "Open the Drive folder" : "Open the upload form"} <ExternalLink size={15} /></a>)}
                    <button className="btn text-[#A81E16] hover:bg-[#A81E16]/10" disabled={busy} onClick={() => window.confirm(`Remove ${r.name} from this event? Their Fest Pass and other events stay, and a main admin can put this back.`) && act(() => staff.removeEntry(r.id))}><Trash2 size={16} /> Remove</button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {!!rows.length && !shown.length && <p className="mt-5 text-steel">No match for "{find}".</p>}
    </div>
  );
};

export default Responses;

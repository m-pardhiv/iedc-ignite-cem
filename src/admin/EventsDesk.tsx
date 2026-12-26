import { ChevronRight, Plus } from "lucide-react";
import { isStillUpcoming, longDate } from "@/lib/eventStyle";
import { photoUrl } from "@/lib/eventsData";
import type { Desk } from "./content";

/** Every event, hidden ones too. */
const EventsDesk = ({ desk, onOpen }: { desk: Desk; onOpen: (event: string) => void }) => (
  <>
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[clamp(1.6rem,3vw,2.1rem)] leading-tight">Events</h1>
        <p className="mt-2 max-w-[60ch] leading-relaxed text-steel">Press an event to change it. The home page lists the five latest.</p>
      </div>
      <button className="btn btn-flame" onClick={() => onOpen("new")}><Plus size={17} aria-hidden="true" /> Add an event</button>
    </div>
    {desk.events.length ? (
      <ul className="mt-6 space-y-2.5">
        {desk.events.map((e) => {
          const note = [e.hidden && "Hidden", isStillUpcoming(e) ? "Upcoming" : !e.photos.length && "No photos yet"].filter(Boolean).join(", ");
          return (
            <li key={e.id}>
              <button onClick={() => onOpen(e.id!)} className="flex w-full items-center gap-4 rounded-[14px] bg-white p-3 pr-4 text-left transition-shadow hover:shadow-[0_10px_24px_-14px_rgb(6_33_42/0.5)]">
                <img src={photoUrl(e.banner)} alt="" className={`h-16 w-16 shrink-0 rounded-[10px] bg-mist object-cover sm:w-24 ${e.hidden ? "opacity-50" : ""}`} />
                <span className="min-w-0 flex-1">
                  <span className="display block leading-snug">{e.title}</span>
                  <span className="mt-0.5 block text-sm text-steel">{longDate(e.date)}</span>
                  {note && <span className="mt-0.5 block text-sm font-semibold">{note}</span>}
                </span>
                <ChevronRight size={19} className="shrink-0 text-steel" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
    ) : <p className="mt-8 rounded-[14px] bg-white p-7 text-steel">There are no events. Add the first one.</p>}
  </>
);

export default EventsDesk;

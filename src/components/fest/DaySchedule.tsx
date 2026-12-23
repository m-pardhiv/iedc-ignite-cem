import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { clock, fest, festEvent, formatDay, minutes, schedule, type Slot } from "@/lib/festData";

const OPEN = 9.5 * 60, CLOSE = 16.25 * 60, SPAN = CLOSE - OPEN;
const pct = (t: number) => ((t - OPEN) / SPAN) * 100;
const isOn = (s: Slot, t: number) => t >= minutes(s.start) && t < minutes(s.end);
const tone = (s: Slot) => (s.event ? { "business-ladder": "bg-flame", "communication-workshop": "bg-gold", quiz: "bg-gold", "idea-point": "bg-flame", "startup-valley": "bg-white" }[s.event] : "bg-[#3B7F90]");

/** Two slots at once get a lane each. */
const lanes = (slots: Slot[]) => slots.map((s, i) => (slots.some((o, k) => k < i && minutes(o.end) > minutes(s.start)) ? 1 : 0));

/** Both days on a time line. Slide through the day to see what is on. */
const DaySchedule = ({ onEvent }: { onEvent: (slug: string) => void }) => {
  const [day, setDay] = useState(0);
  const [time, setTime] = useState(630);
  const { slots, date, note } = schedule[day];
  const lane = lanes(slots), now = slots.filter((s) => isOn(s, time));

  // During the fest, open on today at the current time.
  useEffect(() => {
    const d = new Date();
    const today = schedule.findIndex((s) => s.date === `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
    if (today < 0) return;
    setDay(today);
    setTime(Math.max(OPEN, Math.min(CLOSE, d.getHours() * 60 + d.getMinutes())));
  }, []);

  return (
    <>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Choose a day">
        {schedule.map((d, i) => (
          <button key={d.date} onClick={() => setDay(i)} aria-pressed={i === day} className={`relative min-h-[46px] rounded-full px-5 text-left text-[0.9375rem] font-semibold transition-colors ${i === day ? "text-white" : "bg-ink/[0.07] hover:bg-ink/[0.14]"}`}>
            {i === day && <motion.span layoutId="fest-day" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 350, damping: 32 }} />}
            <span className="relative"><span className="sm:hidden">{formatDay(d.date, true).slice(0, 3)} {formatDay(d.date)}</span><span className="max-sm:hidden">{formatDay(d.date, true)}</span></span>
          </button>
        ))}
      </div>

      <div className="mt-7 grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:gap-10">
        <div className="self-start rounded-[14px] bg-ink p-6 text-white md:p-8 lg:sticky lg:top-28">
          <div className="min-h-[148px] sm:min-h-[128px]">
            <p className="font-semibold tabular-nums text-gold">{clock(time)}</p>
            <div aria-live="polite">
              {now.length
                ? now.map((s) => <p key={s.title} className="display mt-1.5 text-2xl leading-tight">{s.title}</p>)
                : <p className="display mt-1.5 text-2xl leading-tight">Moving to the next one</p>}
            </div>
            <p className="mt-2 text-[0.9375rem] text-white/75">{time >= 600 ? "Startup Valley is open." : "The stalls are setting up."}</p>
          </div>
          <div className="relative mt-5">
            <div className="relative h-[58px]" aria-hidden="true">
              {slots.map((s, i) => {
                const both = slots.some((o, k) => k !== i && minutes(o.start) < minutes(s.end) && minutes(o.end) > minutes(s.start));
                return (
                  <span
                    key={s.title}
                    className={`absolute rounded-[5px] transition-opacity duration-300 ${tone(s)} ${isOn(s, time) ? "opacity-100" : "opacity-40"}`}
                    style={{ left: `calc(${pct(minutes(s.start))}% + 1px)`, width: `calc(${(100 * (minutes(s.end) - minutes(s.start))) / SPAN}% - 2px)`, top: lane[i] ? "52%" : 0, height: both ? "48%" : "100%" }}
                  />
                );
              })}
              <span className="absolute -inset-y-2 w-[3px] -translate-x-1/2 rounded-full bg-white" style={{ left: `${pct(time)}%` }} />
            </div>
            <input
              type="range" min={OPEN} max={CLOSE} step={5} value={time} onChange={(e) => setTime(Number(e.target.value))}
              aria-label="Time of day" aria-valuetext={`${clock(time)}, ${now.map((s) => s.title).join(" and ") || "between sessions"}`}
              className="slider mt-4" style={{ "--fill": `${pct(time)}%` } as React.CSSProperties}
            />
            <div className="mt-1 flex justify-between text-sm tabular-nums text-white/75" aria-hidden="true"><span>{clock(OPEN)}</span><span>{clock(CLOSE)}</span></div>
          </div>
        </div>

        <ol key={date}>
          {slots.map((s) => {
            const on = isOn(s, time), event = s.event && festEvent(s.event);
            return (
              <li key={s.title} className="border-b border-ink/15 first:border-t">
                <button
                  onClick={() => { setTime(minutes(s.start)); if (event && on) onEvent(event.slug); }}
                  className="group grid w-full grid-cols-[86px_1fr] items-baseline gap-3 py-3 text-left"
                >
                  <span className={`text-[0.9375rem] tabular-nums transition-colors ${on ? "font-semibold text-[#B8420B]" : "text-steel"}`}>{clock(s.start)}</span>
                  <span className="transition-transform duration-300 group-hover:translate-x-1">
                    <span className="block font-semibold leading-snug">{s.title}</span>
                    {s.note && <span className="text-sm text-steel">{s.note}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      {note && <p className="mt-5 text-[0.9375rem] text-steel">{note}</p>}
      <p className="sr-only">All sessions are at {fest.venue}.</p>
    </>
  );
};

export default DaySchedule;

import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Plus } from "lucide-react";
import ignoWave from "@/assets/igno/wave.webp";
import Reveal from "@/components/Reveal";
import { dateParts, eventsNewestFirst, isStillUpcoming } from "@/lib/eventStyle";
import { fest, festDates, festDayNumbers, festEvents, festMonthYear, getFestStatus } from "@/lib/festData";

interface Panel {
  key: string;
  to: string;
  day: string;
  month: string;
  title: string;
  category: string;
  date: string;
  text: string;
  cta: string;
  image?: string;
}

const festPanel: Panel = {
  key: "fest",
  to: "/fest",
  day: festDayNumbers,
  month: festMonthYear.slice(0, 3),
  title: fest.name,
  category: getFestStatus().phase === "after" ? "Fest" : "Next up",
  date: `${festDates} ${festMonthYear.split(" ")[1]}`,
  text: `${festEvents.map((e) => e.title).join(", ")}. Two days at ${fest.venue}.`,
  cta: "Go to the fest",
};

const panels: Panel[] = [
  festPanel,
  ...eventsNewestFirst.map((e) => {
    const { day, month } = dateParts(e.date);
    return {
      key: e.slug,
      to: `/events/${e.slug}`,
      day,
      month,
      title: e.title,
      category: isStillUpcoming(e) ? `Upcoming · ${e.category}` : e.category,
      date: e.date,
      text: e.description,
      cta: "Read the full story",
      image: e.mainImage,
    };
  }),
];

/** Wide screens: a row of strips. The one you point at swings open. */
const Strips = () => {
  const [active, setActive] = useState(0);
  return (
    <ul className="hidden h-[420px] gap-2.5 lg:flex">
      {panels.map((p, i) => {
        const on = i === active;
        return (
          <li
            key={p.key}
            className={`event-strip relative min-w-0 overflow-hidden rounded-[14px] ${p.image ? "bg-petrol text-white" : "bg-flame text-ink"}`}
            style={{ flexGrow: on ? 10 : 1 }}
            onMouseEnter={() => setActive(i)}
          >
            <Link to={p.to} onFocus={() => setActive(i)} className="absolute inset-0 z-10 rounded-[14px] focus-visible:!outline-offset-[-6px]" aria-label={`${p.title}, ${p.date}`} />

            {/* Closed: a tinted slice of the poster */}
            <div className={`absolute inset-0 transition-opacity duration-300 ${on ? "opacity-0" : "opacity-100 delay-200"}`} aria-hidden="true">
              {p.image && (
                <>
                  <img src={p.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-60 grayscale" />
                  <div className="absolute inset-0 bg-petrol/80" />
                </>
              )}
              <div className="absolute inset-0 flex flex-col items-center justify-between py-5">
                <p className="display text-center leading-none">
                  <span className={`block ${p.day.length > 2 ? "text-base" : "text-xl"}`}>{p.day}</span>
                  <span className="mt-1 block text-xs font-medium">{p.month}</span>
                </p>
                <p className="max-h-[78%] rotate-180 overflow-hidden text-ellipsis whitespace-nowrap text-[0.9375rem] font-semibold leading-none [writing-mode:vertical-rl]">{p.title}</p>
              </div>
            </div>

            {/* Open. Fixed width, so nothing reflows while the strip is moving. */}
            <div className={`event-strip-open absolute inset-y-0 left-0 grid grid-cols-[1fr_44%] items-center gap-8 py-7 pl-9 pr-7 transition-opacity ${on ? "opacity-100 delay-200 duration-500" : "opacity-0 duration-150"}`} aria-hidden={!on}>
              <div className="min-w-0">
                <p className={`text-sm font-semibold ${p.image ? "text-white/80" : ""}`}>{p.category}</p>
                <h3 className="mt-2 text-[1.625rem] leading-[1.12]">{p.title}</h3>
                <p className="mt-2 font-semibold">{p.date}</p>
                <p className={`mt-3 line-clamp-4 text-[0.9375rem] leading-relaxed ${p.image ? "text-white/85" : ""}`}>{p.text}</p>
                <span className="mt-5 inline-flex items-center gap-2 text-[0.9375rem] font-semibold underline decoration-1 underline-offset-[6px]">{p.cta} <ArrowRight size={16} /></span>
              </div>
              <motion.div
                className="flex h-full min-h-0 items-center justify-center"
                initial={false}
                animate={on ? { y: 0, scale: 1 } : { y: 28, scale: 0.95 }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: on ? 0.1 : 0 }}
              >
                {p.image
                  ? <img src={p.image} alt="" loading="lazy" className="max-h-full max-w-full rounded-lg object-contain" />
                  : <img src={ignoWave} alt="" className="h-[96%] w-auto object-contain" />}
              </motion.div>
            </div>
          </li>
        );
      })}
    </ul>
  );
};

/** Phones and tablets: a list that opens with a tap. */
const Stack = () => {
  const [active, setActive] = useState<number | null>(0);
  return (
    <ul className="lg:hidden">
      {panels.map((p, i) => {
        const on = i === active;
        return (
          <li key={p.key} className="border-b border-white/15 first:border-t">
            <h3>
              <button onClick={() => setActive(on ? null : i)} aria-expanded={on} className="flex min-h-[68px] w-full items-center gap-4 py-3 text-left">
                <span className="w-12 shrink-0 leading-none">
                  <span className={`block ${p.day.length > 2 ? "text-[0.9375rem]" : "text-lg"}`}>{p.day}</span>
                  <span className="mt-1 block text-xs font-medium text-white/75">{p.month}</span>
                </span>
                <span className="flex-1 text-base leading-snug [font-stretch:108%]">{p.title}</span>
                <Plus size={19} className={`shrink-0 transition-transform duration-300 ${on ? "rotate-45" : ""}`} />
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {on && (
                <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden">
                  <div className="pb-7 sm:grid sm:grid-cols-[220px_1fr] sm:items-center sm:gap-7">
                    <div className={`grid h-[230px] place-items-center rounded-xl p-4 ${p.image ? "bg-petrol" : "bg-flame"}`}>
                      <img src={p.image ?? ignoWave} alt="" loading="lazy" className="h-[198px] w-full rounded-md object-contain" />
                    </div>
                    <div className="mt-5 sm:mt-0">
                      <p className="text-sm font-semibold text-white/80">{p.category}, {p.date}</p>
                      <p className="mt-2 line-clamp-5 text-[0.9375rem] leading-relaxed text-white/85">{p.text}</p>
                      <Link to={p.to} className={`btn mt-5 ${p.image ? "btn-line" : "btn-flame"}`}>{p.cta} <ArrowRight size={16} /></Link>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        );
      })}
    </ul>
  );
};

const Events = () => (
  <section id="events" className="section bg-ink text-white">
    <div className="wrap">
      <Reveal className="mb-9 flex flex-wrap items-end justify-between gap-6">
        <div>
          <h2 className="title">What's Happening at IEDC CEM</h2>
          <p className="mt-3 text-white/80">A glimpse of our latest events. Click any card to explore the full story.</p>
        </div>
        <Link to="/events" className="btn btn-line">View All Events <ArrowRight size={16} /></Link>
      </Reveal>
      <Reveal delay={0.08}>
        <Strips />
        <Stack />
      </Reveal>
    </div>
  </section>
);

export default Events;

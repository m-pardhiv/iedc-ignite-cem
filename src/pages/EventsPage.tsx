import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ignoWave from "@/assets/igno/wave.webp";
import { dateParts, eventPhotos, isStillUpcoming, longDate } from "@/lib/eventStyle";
import { photoUrl, type SiteEvent } from "@/lib/eventsData";
import { fest, festDates, festEvents, festMonthYear, formatDay, getFestStatus } from "@/lib/festData";
import { usePageScroll } from "@/lib/scroll";
import { useSite } from "@/lib/siteContent";

const GROUNDS = ["bg-petrol text-white", "bg-white text-ink", "bg-ink text-white"];

/** Full-width card that pins under the header while the next one slides over it. */
const StackCard = ({ index, last, to, label, ground, children, art }: {
  index: number; last: boolean; to: string; label: string; ground: string;
  children: React.ReactNode; art: React.ReactNode;
}) => {
  const ref = useRef<HTMLLIElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1, last ? 1 : 0.93]);
  return (
    <li ref={ref} className="lg:sticky" style={{ top: `${92 + Math.min(index, 6) * 10}px` }}>
      <motion.div style={{ scale }} className="origin-top">
        <Link
          to={to}
          aria-label={label}
          className={`group grid overflow-hidden rounded-[14px] shadow-[0_-8px_30px_-14px_rgb(6_33_42/0.35)] lg:min-h-[400px] lg:grid-cols-2 ${ground}`}
        >
          <div className="flex flex-col justify-between gap-8 p-6 md:p-9">{children}</div>
          <div className="relative flex min-h-[260px] items-center justify-center overflow-hidden p-6 pt-0 lg:p-8">{art}</div>
        </Link>
      </motion.div>
    </li>
  );
};

/** Three prints that fan out on hover, or the poster alone when there are no photos. */
const Prints = ({ event }: { event: SiteEvent }) => {
  const photos = eventPhotos(event).slice(1, 3).map((p) => p.src);
  const frame = "rounded-md shadow-[0_12px_28px_-10px_rgb(6_33_42/0.55)] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]";
  return (
    <>
      {photos[0] && <img src={photos[0]} alt="" loading="lazy" className={`${frame} absolute left-[7%] aspect-[3/4] h-[62%] -rotate-[5deg] object-cover group-hover:-translate-x-3 group-hover:-rotate-[8deg]`} />}
      {photos[1] && <img src={photos[1]} alt="" loading="lazy" className={`${frame} absolute right-[7%] aspect-[3/4] h-[62%] rotate-[5deg] object-cover group-hover:translate-x-3 group-hover:rotate-[8deg]`} />}
      <img src={photoUrl(event.banner)} alt="" loading="lazy" className={`${frame} relative max-h-[250px] max-w-[88%] object-contain group-hover:-translate-y-2 lg:max-h-[92%] ${photos.length ? "lg:max-w-[62%]" : ""}`} />
    </>
  );
};

const EventsPage = () => {
  usePageScroll();
  const { events } = useSite();
  return (
    <div className="min-h-screen bg-mist text-ink">
      <Header />
      <main className="wrap pb-28 pt-28 md:pt-36">
        <h1 className="max-w-[17ch] text-[clamp(2.1rem,4.4vw,3.25rem)] leading-[1.06]">
          Every Moment We've Built Together
        </h1>
        <p className="lede mb-12 mt-4 max-w-[56ch] text-steel">
          Browse all our past and upcoming events — from hackathons to networking sessions. Click any card to view the full event page.
        </p>

        <ol className="space-y-5 lg:space-y-8">
          <StackCard index={0} last={events.length === 0} to="/fest" label={`${fest.name}, ${festDates}`} ground="bg-flame text-ink" art={<img src={ignoWave} alt="" className="h-[250px] w-auto transition-transform duration-500 group-hover:-translate-y-2 lg:h-[340px]" />}>
            <p className="font-semibold">{getFestStatus().phase === "after" ? "Fest" : "Next up"}</p>
            <div>
              <h2 className="text-[clamp(1.75rem,3.1vw,2.5rem)] leading-[1.05]">{fest.name}</h2>
              <p className="mt-3 font-semibold">{festDates} {festMonthYear.split(" ")[1]}</p>
              <ul className="mt-5 max-w-[430px] text-[0.9375rem]">
                {festEvents.map((e) => (
                  <li key={e.slug} className="flex justify-between gap-4 border-t border-ink/25 py-1.5">
                    <span className="font-semibold">{e.title}</span>
                    <span>{e.days.length > 1 ? "Both days" : formatDay(e.days[0])}</span>
                  </li>
                ))}
              </ul>
            </div>
            <span className="btn btn-ink self-start">Go to the fest <ArrowRight size={16} /></span>
          </StackCard>

          {events.map((e, i) => {
            const { day, month, year } = dateParts(e.date);
            return (
              <StackCard key={e.slug} index={i + 1} last={i === events.length - 1} to={`/events/${e.slug}`} label={`${e.title}, ${longDate(e.date)}`} ground={GROUNDS[i % GROUNDS.length]} art={<Prints event={e} />}>
                <div className="flex items-start justify-between gap-6">
                  <p className="flex display items-end gap-2.5 leading-none">
                    <span className="text-[3.25rem] leading-[0.78]">{day}</span>
                    <span className="text-sm font-medium leading-tight">{month}<br />{year}</span>
                  </p>
                  {isStillUpcoming(e) && <span className="rounded-full bg-flame px-3.5 py-1 text-sm font-semibold text-ink">Upcoming</span>}
                </div>
                <div>
                  <p className="text-sm font-semibold opacity-80">{e.category}</p>
                  <h2 className="mt-1.5 text-[1.625rem] leading-[1.14]">{e.title}</h2>
                  <p className="mt-3 line-clamp-3 max-w-[52ch] text-[0.9375rem] leading-relaxed opacity-85">{e.description}</p>
                </div>
              </StackCard>
            );
          })}
        </ol>
      </main>
      <Footer />
    </div>
  );
};

export default EventsPage;

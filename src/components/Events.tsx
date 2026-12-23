import { lazy, Suspense, useEffect, useRef, useState, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import { useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { ArrowRight, CalendarDays, Compass, History, MapPin, Mouse, Star } from "lucide-react";
import festImage from "@/assets/images/iedc-fest.webp";
import Reveal from "@/components/Reveal";
import { useStrike } from "@/components/fest/StrikeTransition";
import { dateParts, eventsNewestFirst, isStillUpcoming } from "@/lib/eventStyle";
import { fest, festDates, festMonthYear, getFestStatus } from "@/lib/festData";
import { useOnScreen } from "@/lib/useOnScreen";
import { canRender3D } from "@/lib/webgl";
import "@/components/events/events.css";

const EventsScene = lazy(() => import("@/components/three/EventsScene"));
const year = festMonthYear.split(" ")[1];
const chip = { before: "Featured Event", during: "On right now", after: "Featured Event" };

/** What the big screen says about the fest. */
const FestWords = ({ onEnter }: { onEnter: (e: MouseEvent<HTMLAnchorElement>) => void }) => (
  <>
    <p className="inline-flex items-center gap-1.5 rounded-full bg-flame px-3 py-1.5 text-[0.8125rem] font-semibold leading-none text-ink"><Star size={13} fill="currentColor" aria-hidden="true" /> {chip[getFestStatus().phase]}</p>
    <h3 className="mt-4 text-[2.4rem] leading-[1.02]">{fest.name} <span className="block text-flame">{year}</span></h3>
    <p className="mt-4 flex items-center gap-2 text-[0.9375rem]"><CalendarDays size={16} className="shrink-0 text-flame" aria-hidden="true" /> {festDates} {year}</p>
    <p className="mt-1.5 flex items-start gap-2 text-[0.9375rem] leading-snug"><MapPin size={16} className="mt-0.5 shrink-0 text-flame" aria-hidden="true" /> {fest.venue}</p>
    <Link to="/fest" onClick={onEnter} className="btn mt-5 !min-h-[42px] shadow-[inset_0_0_0_1.5px_#FF7A2F] after:absolute after:inset-0 hover:bg-flame hover:text-ink">Know More <ArrowRight size={16} /></Link>
  </>
);

/** Events that have been, newest first, strung on a line of light. */
const Timeline = () => {
  const upcoming = eventsNewestFirst.some(isStillUpcoming);
  return (
    <div className="ev-glass rounded-[22px]">
      <h3 className="flex items-center gap-2.5 border-b border-white/10 px-5 py-4 text-base"><History size={18} className="text-flame" aria-hidden="true" /> {upcoming ? "More Events" : "Past Events"}</h3>
      <div className="relative px-2 pb-3 pt-2">
        <span className="ev-line absolute bottom-16 left-[1.6rem] top-1 w-[2px] rounded-full" aria-hidden="true" />
        <ul>
          {eventsNewestFirst.map((e) => {
            const { day, month, year } = dateParts(e.date);
            return (
              <li key={e.slug}>
                <Link to={`/events/${e.slug}`} className="ev-item flex min-h-[68px] items-center gap-3 rounded-xl py-2 pl-3 pr-3 transition-colors hover:bg-white/[0.07]">
                  <span className="ev-dot relative ml-[1px] h-2.5 w-2.5 shrink-0 rounded-full bg-gold" aria-hidden="true" />
                  <span className="w-9 shrink-0 text-center leading-none">
                    <span className="display block text-lg leading-none">{day}</span>
                    <span className="mt-1 block text-xs text-white/75">{month}</span>
                  </span>
                  <span className="h-11 w-11 shrink-0 overflow-hidden rounded-[10px] bg-petrol2"><img src={e.mainImage} alt="" loading="lazy" className="h-full w-full object-cover" /></span>
                  <span className="min-w-0">
                    <span className="line-clamp-2 text-sm font-semibold leading-snug">{e.title}</span>
                    <span className="mt-0.5 block text-xs text-white/70">{isStillUpcoming(e) ? "Upcoming" : year}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="flex justify-end px-2 pt-2"><Link to="/events" className="btn btn-line !min-h-[42px] !px-4 !text-sm">View All Events <ArrowRight size={15} className="text-flame" /></Link></div>
      </div>
    </div>
  );
};

/** Burns from the head down as the section goes by. */
const BurningMatch = () => (
  <div className="ev-match relative h-[7px] w-[250px]" aria-hidden="true">
    <span className="absolute inset-0 rounded-full bg-gradient-to-b from-[#F3DDB0] via-[#E2C48D] to-[#A98A56]" />
    <span className="ev-match-ash absolute inset-y-0 right-0 rounded-r-full bg-gradient-to-r from-[#FF7A2F] via-[#4a2615] via-20% to-[#0B2E39]" />
    <span className="ev-match-spark absolute top-1/2 h-0 w-0">
      <span className="absolute -left-10 -top-10 h-20 w-20 rounded-full bg-[radial-gradient(circle,rgb(255_205_120/.95),rgb(255_122_47/.45)_28%,transparent_66%)]" />
      <svg viewBox="-20 -20 40 40" className="fuse-spark absolute -left-5 -top-5 h-10 w-10"><g stroke="#FFD9A0" strokeWidth="1.8" strokeLinecap="round">{[0, 40, 85, 130, 175, 220, 265, 310].map((a, i) => <path key={a} d={`M0 0 L${i % 2 ? 13 : 18} 0`} transform={`rotate(${a})`} />)}</g><circle r="4" fill="#fff" /></svg>
    </span>
  </div>
);

/** What's on: the fest on the big screen, everything before it down the side. */
const Events = () => {
  const ref = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), face = useRef<HTMLDivElement>(null), shout = useRef<HTMLDivElement>(null), match = useRef<HTMLDivElement>(null);
  const watching = useRef(false);
  const calm = !!useReducedMotion();
  const near = useOnScreen(stage, "120px"), seen = useOnScreen(stage, "-30% 0px");
  const [shown, setShown] = useState(false);
  const [has3D] = useState(canRender3D);
  const [wide, setWide] = useState(() => matchMedia("(min-width: 1024px)").matches);
  const strike = useStrike();

  useEffect(() => { if (seen) setShown(true); }, [seen]);
  useEffect(() => {
    const m = matchMedia("(min-width: 1024px)"), on = () => setWide(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => match.current?.style.setProperty("--burn", Math.min(1, Math.max(0, (v - 0.3) / 0.5)).toFixed(3)));

  const enter = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    strike({ x: e.clientX || innerWidth / 2, y: e.clientY || innerHeight / 2 });
  };

  return (
    <section ref={ref} id="events" data-flush={wide || undefined} className="relative overflow-hidden bg-ink pb-16 pt-24 text-white lg:h-[100svh] lg:max-h-[1080px] lg:min-h-[740px] lg:p-0">
      <div className="pointer-events-none relative z-10 mx-auto max-w-[1500px] px-6 lg:absolute lg:inset-x-0 lg:top-[max(5.75rem,11%)] lg:px-[max(3.5vw,2.5rem)]">
        <Reveal className="lg:pl-[8%]">
          <Link to="/events" className="ev-glass pointer-events-auto mb-4 hidden min-h-[44px] items-center gap-2.5 rounded-full px-5 text-[0.9375rem] font-semibold transition-colors hover:text-gold lg:[@media(min-height:820px)]:inline-flex"><Compass size={18} className="text-flame" aria-hidden="true" /> Explore Events</Link>
          <h2 className="text-[clamp(1.75rem,3.1vw,2.6rem)] leading-[1.1]">
            What's Happening at <span className="relative mt-1 block w-max text-[1.22em] leading-none">IEDC <span className="text-flame">CEM</span>
              <svg viewBox="0 0 320 26" className="absolute -bottom-4 left-[34%] w-[92%] overflow-visible" fill="none" stroke="#FF7A2F" strokeLinecap="round" aria-hidden="true"><path d="M4 21 C80 13 190 14 316 3" strokeWidth="2.6" /><path d="M36 25 C110 17 170 17 232 14" strokeWidth="1.6" opacity=".7" /></svg>
            </span>
          </h2>
          <p className="mt-6 max-w-[40ch] leading-relaxed text-white/85">A glimpse of our latest events. Click any card to explore the full story.</p>
        </Reveal>
      </div>

      <div ref={stage} className="relative h-[min(88vw,460px)] lg:absolute lg:inset-0 lg:h-auto">
        {has3D ? (
          <Suspense><EventsScene image={festImage} wide={wide} face={face} shout={shout} watching={watching} active={near} shown={shown} calm={calm} /></Suspense>
        ) : (
          !wide && <img src={festImage} alt="" className="absolute inset-x-6 top-8 w-[calc(100%-3rem)] rounded-2xl" />
        )}
        <div className="ev-edges pointer-events-none absolute inset-0" aria-hidden="true" />
        {has3D && <div ref={shout} className="pointer-events-none absolute left-0 top-0 opacity-0" aria-hidden="true">
          <div className="ev-shout relative -rotate-12 whitespace-nowrap text-[1.15rem] leading-[0.95] lg:text-[1.7rem]">Let's<br />Explore!
            <svg viewBox="0 0 90 40" className="absolute -right-5 -top-6 w-14 lg:-right-8 lg:-top-8 lg:w-20" stroke="#FF7A2F" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M12 14 L18 24 M44 4 L42 17 M78 12 L66 22" /></svg>
          </div>
        </div>}
        {wide && (
          <div
            ref={face}
            className={`ev-face absolute left-0 top-0 ${has3D ? "opacity-0" : "!left-1/2 !top-[56%] -translate-x-1/2 -translate-y-1/2 rounded-3xl bg-cover bg-center"}`}
            style={has3D ? undefined : { backgroundImage: `url(${festImage})` }}
            onPointerEnter={() => { watching.current = true; }}
            onPointerLeave={() => { watching.current = false; }}
          >
            <div className="relative flex h-full flex-col items-start justify-center px-9"><div className="max-w-[260px]"><FestWords onEnter={enter} /></div></div>
          </div>
        )}
      </div>

      {!wide && <Reveal className="relative z-10 mx-auto max-w-[620px] px-6 pb-10 pt-2"><div className="relative"><FestWords onEnter={enter} /></div></Reveal>}

      <Reveal delay={0.1} className="relative z-10 mx-auto max-w-[620px] px-6 lg:absolute lg:right-[max(2.4vw,calc(50%-750px+2.4vw))] lg:top-[max(6.5rem,16%)] lg:mx-0 lg:w-[292px] lg:px-0 xl:w-[312px]">
        <Timeline />
      </Reveal>

      <div ref={match} className="absolute inset-x-0 bottom-[4.5%] z-10 hidden justify-center lg:flex"><BurningMatch /></div>
      <a href="#gallery" onClick={(e) => { e.preventDefault(); document.getElementById("gallery")?.scrollIntoView({ behavior: calm ? "auto" : "smooth" }); }} className="absolute bottom-[3.2%] left-[62%] z-10 hidden min-h-[44px] items-center gap-2 text-sm text-white/85 transition-colors hover:text-white lg:flex"><Mouse size={19} aria-hidden="true" /> Scroll to explore</a>
    </section>
  );
};

export default Events;

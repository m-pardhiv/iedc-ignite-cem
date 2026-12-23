import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { Compass } from "lucide-react";
import { flight, useFlight } from "@/lib/flight";
import { scrollToTarget } from "@/lib/scroll";
import { useOnScreen } from "@/lib/useOnScreen";
import JourneyPlain from "./JourneyPlain";
import { pillars, programs } from "./programs";
import { Needs, Opening, ProgramsIntro, ProgramWords } from "./Words";
import "./journey.css";

const JourneyScene = lazy(() => import("@/components/three/JourneyScene"));

/** Which side the words go at each program, so the islands swing from one side to the other. */
const SIDE = ["lg:left-[max(5vw,calc(50%-560px))]", "lg:right-[max(5vw,calc(50%-560px))]"];

/**
 * "Build the Future" and the four programs as one trip. The view is pinned while
 * scrolling flies you from the launch pad, past all four islands and out the top.
 */
const Trip = () => {
  const track = useRef<HTMLElement>(null), view = useRef<HTMLDivElement>(null);
  /** Stops travelled so far, 0 to 5: launch pad, overview, then one per program. */
  const trip = useRef({ p: 0 });
  const tags = useRef<(HTMLElement | null)[]>([]);
  const near = useOnScreen(track, "160px");
  const [stop, setStop] = useState(0);
  const [pillar, setPillar] = useState(0);
  const [need, setNeed] = useState<string | null>(null);
  const [wide, setWide] = useState(() => matchMedia("(min-width: 1024px)").matches);

  useEffect(() => {
    const m = matchMedia("(min-width: 1024px)"), on = () => setWide(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);

  useLayoutEffect(() => {
    const el = track.current!;
    const measure = () => {
      flight.journey = { top: el.getBoundingClientRect().top + scrollY, stop: (el.offsetHeight - view.current!.offsetHeight) / 5 };
      read();
    };
    const read = () => {
      const { top, stop } = flight.journey!;
      trip.current.p = Math.min(5, Math.max(0, (scrollY - top) / stop));
      setStop(Math.round(trip.current.p));
    };
    measure();
    window.addEventListener("scroll", read, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    return () => { window.removeEventListener("scroll", read); ro.disconnect(); flight.journey = null; };
  }, []);

  const go = useCallback((i: number) => { const j = flight.journey; if (j) scrollToTarget(j.top + i * j.stop); }, []);
  const pickPillar = useCallback((i: number) => {
    setPillar(i);
    if (i === 1) gsap.timeline({ overwrite: true }).to(flight.hop, { v: 1, duration: 0.8, ease: "power2.inOut" }).to(flight.hop, { v: 0, duration: 1.1, ease: "power2.inOut" }, "+=0.1");
  }, []);
  const tag = (i: number) => (el: HTMLElement | null) => { tags.current[i] = el; };

  return (
    <section ref={track} id="intro" data-flush className="trip relative bg-ink text-white">
      <div id="programs" data-flush className="absolute top-[var(--stop)] h-px w-px" aria-hidden="true" />
      <div ref={view} className="trip-view">
        <div className="absolute inset-0"><Suspense><JourneyScene active={near} trip={trip} stop={stop} pillar={pillar} wide={wide} tags={tags} onPillar={pickPillar} onProgram={(i) => go(i + 2)} /></Suspense></div>
        <div className="trip-edges pointer-events-none absolute inset-0" aria-hidden="true" />

        {/* Names under the things on the launch island, then under each program's island */}
        {pillars.map((p, i) => (
          <div key={p} ref={tag(i)} className="trip-tag"><div className="trip-words" data-on={stop === 0}>
            <button onClick={() => pickPillar(i)} aria-pressed={pillar === i} className={`trip-card min-h-[40px] rounded-full px-3 text-xs font-semibold transition-colors sm:px-4 sm:text-sm ${pillar === i ? "!bg-flame !bg-none text-ink" : "text-white hover:text-gold"}`}>{p}</button>
          </div></div>
        ))}
        {programs.map((p, i) => (
          <div key={p.title} ref={tag(i + 3)} className="trip-tag"><div className="trip-words" data-on={stop === 1}>
            <button onClick={() => go(i + 2)} className="trip-card flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-[0.6875rem] font-semibold transition-colors hover:text-gold lg:min-h-[40px] lg:gap-2 lg:px-4 lg:text-sm"><p.icon size={15} className="hidden text-flame lg:block" aria-hidden="true" /> {p.title}</button>
          </div></div>
        ))}

        <div className="trip-words absolute inset-x-6 bottom-[5.5rem] lg:inset-x-auto lg:bottom-auto lg:left-[max(5vw,calc(50%-560px))] lg:top-1/2 lg:w-[41%] lg:max-w-[480px]" data-on={stop === 0}>
          <div className="lg:-translate-y-[46%]"><Opening /></div>
        </div>

        <div className="trip-words absolute inset-x-6 bottom-[5.5rem] lg:inset-x-auto lg:bottom-auto lg:left-[max(5vw,calc(50%-560px))] lg:top-[15%] lg:w-[34%]" data-on={stop === 1}>
          <ProgramsIntro />
          <div className="mt-4 lg:hidden"><Needs need={need} onPick={(i, n) => { setNeed(n); go(i + 2); }} /></div>
        </div>
        <div className="trip-words absolute bottom-[14%] right-[max(5vw,calc(50%-560px))] hidden w-[41%] max-w-[500px] lg:block" data-on={stop === 1}>
          <Needs need={need} onPick={(i, n) => { setNeed(n); go(i + 2); }} />
        </div>

        {programs.map((p, i) => (
          <div key={p.title} className={`trip-words absolute inset-x-4 bottom-[4.75rem] lg:inset-x-auto lg:bottom-auto lg:top-1/2 lg:w-[43%] lg:max-w-[470px] ${SIDE[i % 2]}`} data-on={stop === i + 2}>
            <div className="trip-card rounded-[22px] p-5 lg:-translate-y-1/2 lg:p-8"><ProgramWords program={p} need={need} /></div>
          </div>
        ))}

        <nav aria-label="Programs" className="trip-words absolute inset-x-0 bottom-4 flex justify-center lg:bottom-7" data-on={stop > 0}>
          <div className="trip-card flex gap-1 rounded-full p-1">
            <button onClick={() => go(1)} aria-label="All programs" aria-current={stop === 1 || undefined} className={`grid h-11 w-11 place-items-center rounded-full transition-colors ${stop === 1 ? "bg-flame text-ink" : "text-white/85 hover:bg-white/10"}`}><Compass size={18} /></button>
            {programs.map((p, i) => (
              <button key={p.title} onClick={() => go(i + 2)} aria-label={p.title} aria-current={stop === i + 2 || undefined} className={`flex h-11 min-w-[44px] items-center justify-center gap-2 rounded-full px-3 text-sm font-semibold transition-colors ${stop === i + 2 ? "bg-flame text-ink" : "text-white/85 hover:bg-white/10"}`}>
                <p.icon size={17} aria-hidden="true" /><span className="hidden xl:inline">{p.title}</span>
              </button>
            ))}
          </div>
        </nav>
      </div>
    </section>
  );
};

const Journey = () => {
  const fly = useFlight();
  // Too short to hold a scene and its words, such as a phone on its side.
  const [tall, setTall] = useState(() => innerHeight >= 560);
  useEffect(() => {
    const m = matchMedia("(min-height: 560px)"), on = () => setTall(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return fly && tall ? <Trip /> : <JourneyPlain />;
};

export default Journey;

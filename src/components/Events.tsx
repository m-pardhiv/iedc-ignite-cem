import StoneText from "@/components/lava/StoneText";
import { lazy, Suspense, useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import { useReducedMotion } from "framer-motion";
import { ArrowRight, CalendarDays, History } from "lucide-react";
import festImage from "@/assets/images/iedc-fest.webp";
import BannerWords from "@/components/events/BannerWords";
import { poster } from "@/components/events/poster";
import Reveal from "@/components/Reveal";
import LandingPad from "@/components/flight/LandingPad";
import { useStrike } from "@/components/fest/StrikeTransition";
import { dateParts, isStillUpcoming, longDate } from "@/lib/eventStyle";
import { photoUrl, type SiteEvent } from "@/lib/eventsData";
import { useSite } from "@/lib/siteContent";
import { sceneMargin, useOnScreen } from "@/lib/useOnScreen";
import { useWide } from "@/lib/useWide";
import { canRender3D } from "@/lib/webgl";
import "@/components/events/events.css";

const EventsScene = lazy(() => import("@/components/three/EventsScene"));

/** As many as fit beside the screen. The rest are on the events page. */
const LATEST = 5;

/** The latest events, newest first, strung on a line of light. `onPoint` is told which one is being looked at. */
const Timeline = ({ events, onPoint }: { events: SiteEvent[]; onPoint?: (e: SiteEvent | null) => void }) => {
  const latest = events.slice(0, LATEST), upcoming = latest.some(isStillUpcoming);
  return (
    <div className="ev-glass rounded-[22px]">
      <h3 className="flex items-center gap-2.5 border-b border-white/10 px-5 py-4 text-base"><History size={18} className="text-flame" aria-hidden="true" /> {upcoming ? "More Events" : "Past Events"}</h3>
      <div className="relative px-2 pb-3 pt-2">
        <span className="ev-line absolute bottom-16 left-[1.6rem] top-1 w-[2px] rounded-full" aria-hidden="true" />
        <ul onPointerLeave={() => onPoint?.(null)} onBlur={() => onPoint?.(null)}>
          {latest.map((e) => {
            const { day, month, year } = dateParts(e.date);
            return (
              <li key={e.slug}>
                <Link
                  to={`/events/${e.slug}`}
                  onPointerEnter={(p) => p.pointerType !== "touch" && onPoint?.(e)}
                  onFocus={(f) => f.target.matches(":focus-visible") && onPoint?.(e)}
                  className="ev-item flex min-h-[68px] items-center gap-3 rounded-xl py-2 pl-3 pr-3 transition-colors hover:bg-white/[0.07]"
                >
                  <span className="ev-dot relative ml-[1px] h-2.5 w-2.5 shrink-0 rounded-full bg-gold" aria-hidden="true" />
                  <span className="w-9 shrink-0 text-center leading-none">
                    <span className="display block text-lg leading-none">{day}</span>
                    <span className="mt-1 block text-xs text-white/75">{month}</span>
                  </span>
                  <span className="h-11 w-11 shrink-0 overflow-hidden rounded-[10px] bg-petrol2"><img src={photoUrl(e.banner)} alt="" loading="lazy" className="h-full w-full object-cover" /></span>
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

/** The banner's address once it has loaded, so the screen never waits on it. Falls back if it can't be loaded. */
const usePicture = (src: string | undefined, fallback: string) => {
  const [ready, setReady] = useState<string>();
  useEffect(() => {
    if (src === undefined) return;
    const img = new Image();
    let gone = false;
    img.crossOrigin = "anonymous"; // the 3D screen may only draw pictures loaded this way
    img.onload = () => { if (!gone) setReady(src || fallback); };
    img.onerror = () => { if (!gone) setReady(fallback); };
    img.src = src || fallback;
    return () => { gone = true; };
  }, [src, fallback]);
  return ready;
};

/** The event being pointed at in the list, once its picture is ready for the big screen. */
const usePreview = (on: boolean) => {
  const [preview, setPreview] = useState<{ event: SiteEvent; canvas: HTMLCanvasElement } | null>(null);
  const timer = useRef(0), wanted = useRef("");
  const point = useCallback((event: SiteEvent | null) => {
    if (!on) return;
    window.clearTimeout(timer.current);
    wanted.current = event?.slug ?? "";
    // A short wait, so the screen does not flicker as the pointer crosses the list.
    timer.current = window.setTimeout(async () => {
      if (!event) return setPreview(null);
      const canvas = await poster(photoUrl(event.banner));
      if (wanted.current === event.slug) setPreview({ event, canvas });
    }, event ? 90 : 180);
  }, [on]);
  useEffect(() => () => { wanted.current = ""; window.clearTimeout(timer.current); }, []);
  return [on ? preview : null, point] as const;
};

/** What the big screen says about an event from the list. */
const PreviewWords = ({ event: e }: { event: SiteEvent }) => (
  <>
    <p className="inline-flex rounded-full bg-white/[0.14] px-3 py-1.5 text-[0.8125rem] font-semibold leading-none">{isStillUpcoming(e) ? "Upcoming" : "Past Event"}</p>
    <h3 className={`mt-4 leading-[1.08] ${e.title.length > 34 ? "text-[1.35rem]" : "text-[1.7rem]"}`}>{e.title}</h3>
    <p className="mt-4 flex items-start gap-2 text-[0.9375rem] leading-snug"><CalendarDays size={16} className="mt-0.5 shrink-0 text-flame" aria-hidden="true" /> {longDate(e.date)}</p>
    <p className="mt-4 flex items-center gap-1.5 text-[0.875rem] font-semibold text-gold">Click to see the full story <ArrowRight size={15} aria-hidden="true" /></p>
  </>
);

/** What's on: the main banner on the big screen, the latest events down the side. */
const Events = () => {
  const stage = useRef<HTMLDivElement>(null), face = useRef<HTMLDivElement>(null), shout = useRef<HTMLDivElement>(null);
  const watching = useRef(false);
  const calm = !!useReducedMotion();
  const near = useOnScreen(stage, sceneMargin("-5% 0px")), seen = useOnScreen(stage, "-30% 0px");
  const [shown, setShown] = useState(false);
  const [has3D] = useState(canRender3D);
  const wide = useWide();
  const strike = useStrike();
  const { banner, events, settled } = useSite();
  const picture = usePicture(settled ? photoUrl(banner.image) : undefined, festImage);

  // Only where there is a big screen beside the list, and a pointer to point with.
  const [preview, point] = usePreview(wide && has3D);
  const last = useRef<SiteEvent | null>(null);
  if (preview) last.current = preview.event;
  useEffect(() => { watching.current = !!preview; }, [preview]);

  useEffect(() => { if (seen) setShown(true); }, [seen]);

  const enter = (e: MouseEvent<HTMLAnchorElement>) => {
    if (banner.link !== "/fest" || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    strike({ x: e.clientX || innerWidth / 2, y: e.clientY || innerHeight / 2 });
  };

  return (
    <section id="events" data-flush={wide || undefined} className="relative overflow-hidden bg-ink pb-16 pt-24 text-white lg:h-[100svh] lg:max-h-[1080px] lg:min-h-[740px] lg:p-0">
      <div className="pointer-events-none relative z-10 mx-auto max-w-[1120px] px-6 lg:absolute lg:inset-x-0 lg:top-[max(6.5rem,12%)] xl:max-w-[min(1560px,calc(100vw-7.5rem))]">
        <Reveal>
          <h2 className="text-[clamp(min(2rem,6.5vw),3.4vw,3rem)] leading-[1.1]">
            <StoneText>{"What's Happening\nat *IEDC CEM*"}</StoneText>
          </h2>
          <p className="mt-6 max-w-[40ch] leading-relaxed text-white/85">A glimpse of our latest events. Click any card to explore the full story.</p>
        </Reveal>
        <LandingPad stop="events" className="!absolute right-6 top-[3.4rem] [--u:0.34px] max-[350px]:right-3 max-[350px]:[--u:0.26px] lg:!hidden" />
      </div>

      {/* On a phone the scene runs on behind the banner's words, so Igno can sit beside them. */}
      <div className="relative lg:static">
        <div ref={stage} className="absolute inset-0">
          {!picture ? null : has3D ? (
            <Suspense><EventsScene image={picture} preview={preview?.canvas ?? null} wide={wide} face={face} shout={shout} watching={watching} active={near} shown={shown} calm={calm} /></Suspense>
          ) : (
            !wide && <img src={picture} alt="" className="absolute inset-x-6 top-8 w-[calc(100%-3rem)] rounded-2xl" />
          )}
          <div className="ev-edges pointer-events-none absolute inset-0" aria-hidden="true" />
          {has3D && <div ref={shout} className="pointer-events-none absolute left-0 top-0 opacity-0" aria-hidden="true">
            <div className="ev-shout relative -rotate-12 whitespace-nowrap text-[1.15rem] leading-[0.95] lg:text-[1.2rem] xl:text-[1.7rem]">Let's<br />Explore!
              <svg viewBox="0 0 90 40" className="absolute -right-5 -top-6 w-14 xl:-right-8 xl:-top-8 xl:w-20" stroke="#FF7A2F" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M12 14 L18 24 M44 4 L42 17 M78 12 L66 22" /></svg>
            </div>
          </div>}
          {wide && (
            <div
              ref={face}
              className={`ev-face absolute left-0 top-0 ${has3D ? "opacity-0" : "!left-[34%] !top-[56%] xl:!left-[42%] -translate-x-1/2 -translate-y-1/2 rounded-3xl bg-cover bg-center"}`}
              style={has3D ? undefined : { backgroundImage: picture && `url("${picture}")` }}
              onPointerEnter={() => { watching.current = true; }}
              onPointerLeave={() => { watching.current = false; }}
            >
              <div className={`relative flex h-full flex-col items-start justify-center px-9 transition-opacity duration-300 ${preview ? "opacity-0" : ""}`}><div className="max-w-[260px]"><BannerWords banner={banner} onPress={enter} /></div></div>
              <div className={`pointer-events-none absolute inset-0 flex flex-col items-start justify-center px-9 transition-opacity duration-300 ${preview ? "" : "opacity-0"}`} aria-hidden="true">
                <div className="max-w-[250px]">{last.current && <PreviewWords event={last.current} />}</div>
              </div>
            </div>
          )}
        </div>

        {!wide && (
          <div className="pointer-events-none relative z-10 mx-auto max-w-[620px] px-6 pb-10 pt-[calc(min(78vw,460px)+0.5rem)]">
            <Reveal><div className={`pointer-events-auto relative ${has3D ? "mr-[6.75rem]" : ""}`}><BannerWords banner={banner} onPress={enter} /></div></Reveal>
          </div>
        )}
      </div>

      {/* On a wide screen the rocket stands to the left of the list, over the big screen. */}
      <div className="relative z-10 mx-auto max-w-[620px] px-6 lg:absolute lg:right-6 lg:top-[max(13.25rem,25%)] lg:mx-0 lg:w-[292px] lg:px-0 xl:right-[max(5.25rem,calc(50%-780px+1.5rem))] xl:w-[312px]">
        <LandingPad stop="events" className="!absolute bottom-full right-full -mb-3 mr-[7.25rem] !hidden [--u:0.62px] lg:!block" />
        <Reveal delay={0.1}>{events.length > 0 && <Timeline events={events} onPoint={point} />}</Reveal>
      </div>
    </section>
  );
};

export default Events;

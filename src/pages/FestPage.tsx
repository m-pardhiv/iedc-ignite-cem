import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowUpRight, Plus } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Reveal from "@/components/Reveal";
import StoneText from "@/components/lava/StoneText";
import standing from "@/assets/doom/igno-stand.webp";
import DoomClock from "@/components/doom/DoomClock";
import HotChain from "@/components/doom/HotChain";
import World from "@/components/doom/World";
import { gate } from "@/components/doom/gate";
import Plaques from "@/components/doom/Plaques";
import MeteorNight from "@/components/doom/games/MeteorNight";
import Seals from "@/components/doom/games/Seals";
import Stall from "@/components/doom/games/Stall";
import type { LordHandle } from "@/components/doom/world/Lord";
import DaySchedule from "@/components/fest/DaySchedule";
import Emblem from "@/components/fest/Emblem";
import IdeaToy from "@/components/fest/toys/IdeaToy";
import LadderToy from "@/components/fest/toys/LadderToy";
import QuizToy from "@/components/fest/toys/QuizToy";
import ValleyToy from "@/components/fest/toys/ValleyToy";
import VoiceToy from "@/components/fest/toys/VoiceToy";
import PhotoStage from "@/components/gallery/PhotoStage";
import { fest, festDates, festEvents, festMonthYear, formatDay, registrationClosed, type FestEvent, type FestSlug } from "@/lib/festData";
import { useFormLinks } from "@/lib/festLinks";
import { scrollToTarget, usePageScroll } from "@/lib/scroll";
import { useSite } from "@/lib/siteContent";
import { canRender3D } from "@/lib/webgl";
import "@/components/landing/landing.css";
import "@/components/doom/doom.css";


const toys: Record<FestSlug, ReactNode> = {
  "business-ladder": <LadderToy />,
  "startup-valley": <ValleyToy />,
  "communication-workshop": <VoiceToy />,
  quiz: <QuizToy />,
  "idea-point": <IdeaToy />,
};

/** Keeps "3:00 PM" and "14 January" on one line. */
const tie = (s: string) => s.replace(/(\d) (AM|PM|January)/g, "$1\u00a0$2");

const jumpTo = (id: string) => {
  const el = document.getElementById(id);
  if (el) scrollToTarget(el);
};

/** One event on the chain: the facts on one side, something to try on the other. */
const Chapter = ({ event, link, index, lit }: { event: FestEvent; link?: string; index: number; lit: boolean }) => {
  const flip = index % 2 === 1;
  const valley = event.slug === "startup-valley";
  const facts: [string, string | undefined][] = [
    ["Day", event.days.length > 1 ? festDates : formatDay(event.days[0], true)],
    ["Time", event.time],
    ["Team", event.team],
    ["Fee", event.fee],
    ["Places", event.places],
    ["Prize", event.prize],
  ];
  return (
    <article id={event.slug} data-world={event.slug} aria-labelledby={`${event.slug}-title`} className="relative grid items-center gap-8 pl-16 lg:grid-cols-2 lg:gap-x-40 lg:pl-0">
      {/* The seal on the chain. It lights when the heat gets here. */}
      <div data-link className={`absolute left-[2px] top-[-6px] z-10 h-[48px] w-[48px] lg:left-1/2 lg:top-1/2 lg:h-[92px] lg:w-[92px] lg:-translate-x-1/2 lg:-translate-y-1/2 ${lit ? "seal-lit" : ""}`} aria-hidden="true">
        <motion.span className="seal absolute inset-0 bg-gold" initial={false} animate={lit ? { scale: [1, 1.9], opacity: [0.8, 0] } : { scale: 1, opacity: 0 }} transition={{ duration: 0.9, ease: "easeOut" }} />
        <motion.span className="absolute inset-0 grid place-items-center" initial={false} animate={{ scale: lit ? 1 : 0.94 }} transition={{ duration: 0.5 }}>
          <span className="seal seal-rim absolute inset-0" /><span className="seal seal-face absolute inset-[4px] lg:inset-[6px]" />
          <Emblem name={event.emblem} colors={lit ? ["#ff8a35", "#ffd08a", "#3a1006"] : ["#7f8d89", "#4b5855", "#141c1d"]} className="relative h-[48%] w-[48%]" />
        </motion.span>
      </div>

      <Reveal className={flip ? "lg:order-2" : ""}>
        <h3 id={`${event.slug}-title`} className="text-[clamp(1.75rem,3.1vw,2.5rem)] leading-[1.08]">{event.title}</h3>
        <p className="mt-2 text-lg font-semibold text-gold">{event.line}</p>
        <p className="lead mt-4 max-w-[52ch]">{event.description}</p>
        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 text-[0.9375rem] sm:grid-cols-3 lg:grid-cols-2">
          {facts.filter(([, v]) => v).map(([k, v]) => (
            <div key={k}><dt className="text-sm text-white/75">{k}</dt><dd className="mt-0.5 font-semibold leading-snug">{tie(v!)}</dd></div>
          ))}
        </dl>
        {!registrationClosed() && (link
          ? <a href={link} target="_blank" rel="noopener noreferrer" className="btn stone btn-molten mt-7">{valley ? "Run a stall" : "Register for this"} <ArrowUpRight size={16} aria-hidden="true" /></a>
          : <p className="lead mt-7 text-[0.9375rem]">{valley ? "Want to run a stall? Sign-up opens here soon." : "Registration opens here soon."}</p>)}
        {valley && <p className="lead mt-5 max-w-[46ch] text-[0.9375rem]">IEDC keeps 10 to 20% of what a stall sells.</p>}
      </Reveal>
      <Reveal delay={0.08} className={`min-w-0 ${flip ? "lg:order-1" : ""}`}>
        <div className="plate p-5 sm:p-7">{toys[event.slug]}</div>
      </Reveal>
    </article>
  );
};

const questions: [string, string][] = [
  ["How do I register?", "Each event has its own Google Form. Press the button on an event to open it, and fill in one for every event you want to join."],
  ["When does registration close?", `Online registration closes on ${formatDay(fest.registrationCloses)}. After that you can register on the spot while places remain.`],
  ["Do I have to pay?", "The Communication Workshop is free, and so is visiting or running a Startup Valley stall. Business Ladder and Idea Point cost ₹100 per team, and the Quiz costs ₹20 per team."],
  ["What if Business Ladder is full?", "It takes 20 teams. Anyone after that goes on a waitlist."],
  ["How do coupons work?", "Startup Valley stalls sell for real money, and you pay them with IEDC coupons."],
];

/**
 * The fest page goes down into a burning chasm. One world is drawn behind all of it, and an iron
 * chain leads through the five events to Igno's throne. See components/doom.
 */
const FestPage = () => {
  usePageScroll();
  const root = useRef<HTMLDivElement>(null), lord = useRef<LordHandle | null>(null);
  const reduced = !!useReducedMotion();
  const [has3D, setHas3D] = useState(canRender3D);
  const flat = useCallback(() => setHas3D(false), []);
  // With nothing to build, the gate has nothing to wait for.
  useEffect(() => { if (!has3D) gate.built(); }, [has3D]);
  const [caught, setCaught] = useState(0);
  const closed = registrationClosed();
  const { links } = useFormLinks(), { festPhotos } = useSite();
  const open = closed ? [] : festEvents.filter((e) => links[e.slug]);

  // Igno gets up from his throne when the heat reaches the end of the chain.
  const reached = useCallback((n: number) => {
    setCaught(n);
    if (n > festEvents.length) lord.current?.wake();
  }, []);

  useEffect(() => {
    const before = document.title;
    document.title = `${fest.name}, ${festDates} — ${fest.venue}`;
    return () => { document.title = before; };
  }, []);

  return (
    <div ref={root} className={`doom ${has3D ? "" : "doom-flat"}`}>
      {has3D && <World root={root} lord={lord} calm={reduced} onFail={flat} />}
      <Header />
      <main>
        {/* ── The plain ── */}
        <section className="relative flex min-h-[560px] flex-col justify-end lg:h-[100svh] lg:justify-center max-lg:h-[100svh] max-lg:bg-[linear-gradient(transparent_55%,rgb(6_13_14/0.72)_72%,rgb(6_13_14/0.72)_88%,transparent)]">
          {!has3D && <img src={standing} alt="Igno in an iron mask and a green cloak" className="absolute right-[14%] top-[16%] h-[44%] lg:top-auto lg:bottom-[12%] lg:h-[66%]" />}
          <motion.div className="wrap pb-12 lg:pb-0" initial={{ y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.9, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}>
            <h1 className="w-fit text-[clamp(3.6rem,7.8vw,6rem)] leading-[0.95]"><StoneText>{fest.name.replace(/\S+$/, "*$&*")}</StoneText></h1>
            <p className="display mt-6 w-fit text-xl">{festDates} {festMonthYear.split(" ")[1]}</p>
            <p className="lead mt-1 w-fit">{fest.venue}</p>
            <button onClick={() => jumpTo("lineup")} className="btn stone btn-molten mt-7">See the events <ArrowDown size={16} aria-hidden="true" /></button>
            {has3D && <p className="lead mt-5 w-fit text-[0.9375rem] !text-white/80">Press Igno to see who's under the mask. Press the sky at your own risk.</p>}
          </motion.div>
        </section>

        {/* ── The clock ── */}
        <section className="section lg:!pt-[24vh]" aria-label="Countdown to the fest"><div className="wrap" data-world="clock"><DoomClock /></div></section>

        {/* ── Five plaques ── */}
        <section id="lineup" className="section !pt-10" data-world="lineup">
          <div className="wrap">
            <div className="text-center">
              <h2 className="title"><StoneText>The *lineup*</StoneText></h2>
              <p className="lead mx-auto mt-3 max-w-[52ch]">Five events over two days. Press one to go to it, or follow the chain down through all of them.</p>
            </div>
            <Plaques onOpen={jumpTo} />
          </div>
        </section>

        <section className="pb-10 pt-6" aria-label="Meteor Night, a game"><MeteorNight /></section>

        {/* ── The chain ── */}
        <section aria-label="The five events">
          <div className="wrap">
            <HotChain onReach={reached}>
              <div className="space-y-28 pb-24 pt-24 lg:space-y-44 lg:pt-36">
                {festEvents.map((e, i) => <Chapter key={e.slug} event={e} link={links[e.slug]} index={i} lit={caught > i} />)}
              </div>
              <div data-link className="h-1" />
            </HotChain>
          </div>
        </section>

        {/* ── The throne ── */}
        <section className="pb-24 text-center">
          <div data-world="throne" className="h-[54svh] lg:h-[68svh]">{!has3D && <img src={standing} alt="" className="mx-auto h-full py-6" />}</div>
          <div className="wrap">
            <h2 className="title"><StoneText>{closed ? "Online registration\nhas *closed*" : "Pick your *events*"}</StoneText></h2>
            <p className="lead mx-auto mt-3 max-w-[48ch]">
              {closed ? "You can still register on the spot while places remain." : tie(`${open.length ? "Each event has its own form. " : ""}Online registration closes on ${formatDay(fest.registrationCloses)}.`)}
            </p>
            {open.length > 0 && (
              <ul className="mx-auto mt-7 flex max-w-[760px] flex-wrap justify-center gap-3">
                {open.map((e) => <li key={e.slug}><a href={links[e.slug]} target="_blank" rel="noopener noreferrer" className="btn stone btn-molten">{e.slug === "startup-valley" ? "Run a stall" : e.title} <ArrowUpRight size={16} aria-hidden="true" /></a></li>)}
              </ul>
            )}
          </div>
        </section>

        {/* ── Schedule, and a stall to run ── */}
        <section id="schedule" className="section" data-world="schedule">
          <div className="wide">
            <h2 className="title mb-7"><StoneText>Day by *day*</StoneText></h2>
            <div className="grid items-start gap-8 xl:grid-cols-[1fr_390px]">
              <DaySchedule onEvent={jumpTo} />
              <Stall />
            </div>
          </div>
        </section>

        {/* ── Photos, once there are some ── */}
        {festPhotos.length > 0 && (
          <section id="gallery" className="section overflow-hidden" data-world="gallery">
            <div className="wrap mb-10"><h2 className="title"><StoneText>Caught at the *fest*</StoneText></h2></div>
            <div data-solid><PhotoStage photos={festPhotos} /></div>
          </section>
        )}

        {/* ── Questions, and seals to break ── */}
        <section className="section" data-world="questions">
          <div className="wide">
            <h2 className="title mb-7"><StoneText>Good to *know*</StoneText></h2>
            <div className="grid items-start gap-8 xl:grid-cols-[1fr_440px]">
              <div className="plate px-6 py-3 sm:px-8">
                {questions.map(([q, a]) => (
                  <details key={q} className="group border-b border-white/15 last:border-b-0">
                    <summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-4 py-3 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                      {q} <Plus size={19} className="shrink-0 text-gold transition-transform duration-300 group-open:rotate-45" aria-hidden="true" />
                    </summary>
                    <p className="max-w-[60ch] pb-5 leading-relaxed text-white/85">{a}</p>
                  </details>
                ))}
                <p className="flex flex-wrap items-center justify-between gap-3 border-t border-white/15 py-4 text-white/85">Got a question that isn't here? <Link to="/#contact" className="btn btn-iron">Ask the IEDC team</Link></p>
              </div>
              <Seals />
            </div>
          </div>
        </section>

        {/* ── The lake at the bottom ── */}
        <div data-world="lake" className="h-[300px] lg:h-[380px]" aria-hidden="true" />
      </main>
      <div data-world-end className="relative z-[1]"><Footer /></div>
    </div>
  );
};

export default FestPage;

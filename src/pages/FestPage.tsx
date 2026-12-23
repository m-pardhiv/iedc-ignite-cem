import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowRight, Plus } from "lucide-react";
import EmberField from "@/components/EmberField";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Reveal from "@/components/Reveal";
import ignoJump from "@/assets/igno/jump.webp";
import Countdown from "@/components/fest/Countdown";
import DaySchedule from "@/components/fest/DaySchedule";
import Emblem from "@/components/fest/Emblem";
import Fuse from "@/components/fest/Fuse";
import { EventMatchbox } from "@/components/fest/Matchbox";
import IdeaToy from "@/components/fest/toys/IdeaToy";
import LadderToy from "@/components/fest/toys/LadderToy";
import QuizToy from "@/components/fest/toys/QuizToy";
import ValleyToy from "@/components/fest/toys/ValleyToy";
import VoiceToy from "@/components/fest/toys/VoiceToy";
import PhotoStage from "@/components/gallery/PhotoStage";
import { festGallery } from "@/lib/eventStyle";
import { fest, festDates, festEvents, festMonthYear, formatDay, registrationClosed, type FestEvent, type FestSlug } from "@/lib/festData";
import { inWords, useFestForms, type EventForm } from "@/lib/festRegistration";
import { scrollToTarget, usePageScroll } from "@/lib/scroll";
import { useOnScreen } from "@/lib/useOnScreen";
import { canRender3D } from "@/lib/webgl";

const FestScene = lazy(() => import("@/components/three/FestScene"));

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

/** One event on the fuse: the facts on one side, something to try on the other. */
const Chapter = ({ event, form, index, lit }: { event: FestEvent; form: EventForm; index: number; lit: boolean }) => {
  const flip = index % 2 === 1;
  const { team, fee, places } = inWords(event, form);
  const valley = event.slug === "startup-valley";
  const facts: [string, string | undefined][] = [
    ["Day", event.days.length > 1 ? festDates : formatDay(event.days[0], true)],
    ["Time", event.time],
    ["Team", team],
    ["Fee", fee],
    ["Places", places],
    ["Prize", event.prize],
  ];
  return (
    <article id={event.slug} aria-labelledby={`${event.slug}-title`} className="relative grid items-center gap-9 pl-16 lg:grid-cols-2 lg:gap-x-40 lg:pl-0">
      {/* The charge on the fuse. It catches when the spark gets here. */}
      <div data-fuse className="absolute left-[-3px] top-0 z-10 grid h-[58px] w-[58px] place-items-center lg:left-1/2 lg:top-1/2 lg:h-[84px] lg:w-[84px] lg:-translate-x-1/2 lg:-translate-y-1/2" aria-hidden="true">
        <motion.span className="absolute inset-0 rounded-full border-2 border-gold" initial={false} animate={lit ? { scale: [1, 2.1], opacity: [0.9, 0] } : { scale: 1, opacity: 0 }} transition={{ duration: 0.9, ease: "easeOut" }} />
        <motion.span className={`absolute inset-0 rounded-full transition-colors duration-300 ${lit ? "bg-flame" : "bg-petrol2"}`} initial={false} animate={{ scale: lit ? [1, 1.22, 1] : 0.86 }} transition={{ duration: 0.5 }} />
        <Emblem name={event.emblem} colors={lit ? ["#06212A", "#F7F9F8", "#FF7A2F"] : ["#8FB4BD", "#5F98A6", "#17505F"]} className="relative h-[54%] w-[54%]" />
      </div>

      <Reveal className={flip ? "lg:order-2" : ""}>
        <h3 id={`${event.slug}-title`} className="text-[clamp(1.75rem,3.1vw,2.5rem)] leading-[1.08]">{event.title}</h3>
        <p className="mt-2 text-lg font-semibold text-gold">{event.line}</p>
        <p className="mt-4 max-w-[52ch] leading-relaxed text-white/85">{event.description}</p>
        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 text-[0.9375rem] sm:grid-cols-3 lg:grid-cols-2">
          {facts.filter(([, v]) => v).map(([k, v]) => (
            <div key={k}><dt className="text-sm text-white/75">{k}</dt><dd className="mt-0.5 font-semibold leading-snug">{tie(v!)}</dd></div>
          ))}
        </dl>
        {form.open && !registrationClosed() && (
          <Link to={`/fest/register?event=${event.slug}`} className="btn btn-flame mt-7">{valley ? "Run a stall" : "Register for this"} <ArrowRight size={16} /></Link>
        )}
        {!form.open && !registrationClosed() && !valley && <p className="mt-7 text-[0.9375rem] text-white/80">Registration for this isn't open right now.</p>}
        {valley && <p className="mt-5 max-w-[46ch] text-[0.9375rem] text-white/80">{form.open ? "" : "Want to run a stall? Sign-up opens here soon. "}IEDC keeps 10 to 20% of what a stall sells.</p>}
      </Reveal>
      <Reveal delay={0.08} className={`min-w-0 ${flip ? "lg:order-1" : ""}`}>
        <div className="rounded-[14px] bg-petrol p-5 sm:p-7">{toys[event.slug]}</div>
      </Reveal>
    </article>
  );
};

/** Embers thrown out when the fuse reaches the end. */
const Burst = ({ on }: { on: boolean }) => (
  <div className="pointer-events-none absolute left-1/2 top-0" aria-hidden="true">
    {Array.from({ length: 30 }, (_, i) => {
      const a = i * 2.4, r = 130 + ((i * 53) % 210);
      return (
        <motion.span
          key={i}
          className="absolute h-2 w-2 rounded-full"
          style={{ background: ["#FF7A2F", "#FFB347", "#E5342B"][i % 3] }}
          initial={false}
          animate={on ? { x: [0, Math.cos(a) * r], y: [0, Math.sin(a) * r * 0.8, Math.sin(a) * r * 0.8 + 120], opacity: [0, 1, 0], scale: [1.4, 1, 0.2] } : { opacity: 0 }}
          transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
        />
      );
    })}
  </div>
);

const list = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0]);
/** The money and waitlist answers follow what coordinators set. */
const answers = (forms: Record<string, EventForm>): [string, ReactNode][] => {
  const ours = festEvents.filter((e) => e.entry);
  const paid = ours.filter((e) => forms[e.slug].fee > 0), cash = paid.filter((e) => forms[e.slug].cash_ok).map((e) => e.title);
  const free = ours.filter((e) => !forms[e.slug].fee).map((e) => (e.slug === "communication-workshop" ? "the Communication Workshop" : e.title));
  const waiting = ours.filter((e) => forms[e.slug].when_full === "waitlist" && forms[e.slug].capacity);
  return [
  ["What is a Fest Pass?", "Your free registration for the fest. Every student gets their own, and you tick the events you want to join while filling it in."],
  ["When does registration close?", `Online registration closes on ${formatDay(fest.registrationCloses)}. After that you can register on the spot while places remain.`],
  ["Do I have to pay?", `${free.length ? `${list(["The Fest Pass", ...free])} are free.` : "The Fest Pass is free."}${paid.length ? ` ${paid.map((e) => `${e.title} costs ₹${forms[e.slug].fee} per ${forms[e.slug].mates_max ? "team" : "person"}`).join(". ")}.` : ""}`],
  ...(paid.length ? [["How do I pay?", `By UPI. You pay first, then type the UTR number into the registration form.${cash.length ? ` You can also pay for ${list(cash)} in cash at the door.` : ""}`] as [string, ReactNode]] : []),
  ["Can I join more events later?", "Yes. Open the registration form, choose \"I already have a pass\", and tick the events you want to add."],
  ...waiting.map((e): [string, ReactNode] => [`What if ${e.title} is full?`, `It takes ${forms[e.slug].capacity} ${forms[e.slug].mates_max ? "teams" : "people"}. Anyone after that goes on a waitlist.`]),
  ["How do coupons work?", "Startup Valley stalls sell for real money, and you pay them with IEDC coupons."],
  ];
};

/**
 * The fest page is one long fuse. It is lit under the countdown, burns through
 * all five events as you scroll, and goes off at the Fest Pass.
 */
const FestPage = () => {
  usePageScroll();
  const hero = useRef<HTMLElement>(null);
  const onScreen = useOnScreen(hero);
  const reduced = useReducedMotion();
  const [has3D] = useState(canRender3D);
  const [caught, setCaught] = useState(0);
  const closed = registrationClosed();
  const { events: forms } = useFestForms();
  const blown = caught > festEvents.length;

  useEffect(() => {
    const before = document.title;
    document.title = `${fest.name}, ${festDates} — ${fest.venue}`;
    return () => { document.title = before; };
  }, []);

  return (
    <div className="bg-mist text-ink">
      <Header />

      {/* ── Lit ── */}
      <section ref={hero} className="relative flex min-h-[600px] flex-col overflow-hidden bg-ink text-white lg:h-[min(100svh,860px)]">
        <div className="relative h-[54svh] min-h-[380px] max-lg:[mask-image:linear-gradient(#000_84%,transparent)] lg:absolute lg:inset-0 lg:h-auto">
          {has3D ? (
            <Suspense><FestScene active={onScreen} intro={!reduced} /></Suspense>
          ) : (
            <img src={ignoJump} alt="Igno, the IEDC flame mascot" className="absolute bottom-10 right-[14%] h-[70%]" />
          )}
        </div>
        <div className="pointer-events-none relative flex flex-1 items-center">
          <motion.div
            className="wrap pb-14 pt-6 lg:py-0"
            initial={{ y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.9, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            <h1 className="leading-none">
              <span className="block text-[clamp(3.2rem,8vw,6rem)] leading-[0.95]">{fest.name.split(" ")[0]}</span>{" "}
              <span className="mt-2 block text-[clamp(1.5rem,3.3vw,2.5rem)]">{fest.name.split(" ").slice(1).join(" ")}</span>
            </h1>
            <p className="display mt-6 text-xl">{festDates} {festMonthYear.split(" ")[1]}</p>
            <p className="mt-1 text-white/80">{fest.venue}</p>
            <div className="pointer-events-auto mt-7 flex flex-wrap gap-2.5">
              {!closed && <Link to="/fest/register" className="btn btn-flame">Get your Fest Pass <ArrowRight size={16} /></Link>}
              <button onClick={() => jumpTo("lineup")} className={`btn ${closed ? "btn-flame" : "btn-line"}`}>See the events <ArrowDown size={16} /></button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Countdown ── */}
      <section className="striker overflow-hidden py-14 text-white md:py-16" aria-label="Countdown to the fest">
        <div className="wrap"><Countdown /></div>
      </section>

      {/* ── The boxes ── */}
      <section id="lineup" className="section overflow-hidden">
        <div className="wrap">
          <h2 className="title">The lineup</h2>
          <p className="mt-3 max-w-[52ch] leading-relaxed text-steel">Five events over two days. Open a box to jump to it, or scroll and let the fuse take you through all of them.</p>
          <ul className="mt-16 flex flex-wrap justify-center gap-x-9 gap-y-16 sm:gap-x-12 lg:flex-nowrap lg:justify-between lg:gap-x-12 lg:pr-4">
            {festEvents.map((e, i) => (
              <motion.li
                key={e.slug}
                className="w-[132px] sm:w-[160px] lg:w-auto lg:flex-1"
                initial={{ y: 50, opacity: 0 }}
                whileInView={{ y: 0, opacity: 1 }}
                viewport={{ once: true, margin: "0px 0px -10% 0px" }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: i * 0.07 }}
              >
                <EventMatchbox event={e} index={i} onOpen={() => jumpTo(e.slug)} />
              </motion.li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── The fuse ── */}
      <section className="stage-bg fuse-bg overflow-hidden" aria-label="The five events">
        <EmberField count={34} />
        <div className="wrap">
          <Fuse onReach={setCaught}>
            <div className="space-y-28 pb-36 pt-28 lg:space-y-44 lg:pb-36 lg:pt-40">
              {festEvents.map((e, i) => <Chapter key={e.slug} event={e} form={forms[e.slug]} index={i} lit={caught > i} />)}
            </div>
            <div data-fuse className="h-1" />
          </Fuse>

          <div className="relative pb-24 text-center lg:pb-32">
            <Burst on={blown} />
            <motion.img
              src={ignoJump} alt="Igno leaping" className="mx-auto h-[210px] w-auto"
              initial={false}
              animate={blown || reduced ? { scale: 1, y: 0, opacity: 1 } : { scale: 0.5, y: 50, opacity: 0 }}
              transition={{ type: "spring", stiffness: 210, damping: 15 }}
            />
            <h2 className="title mt-5">{closed ? "Online registration has closed" : "One free pass for both days"}</h2>
            <p className="mx-auto mt-3 max-w-[48ch] leading-relaxed text-white/80">
              {closed ? "You can still register on the spot while places remain." : `Every student gets their own. Tick the events you want and you're in. Online registration closes on ${formatDay(fest.registrationCloses)}.`}
            </p>
            {!closed && <Link to="/fest/register" className="btn btn-flame mt-7">Get your Fest Pass <ArrowRight size={16} /></Link>}
          </div>
        </div>
      </section>

      {/* ── Schedule ── */}
      <section id="schedule" className="section">
        <div className="wrap">
          <h2 className="title mb-7">Day by day</h2>
          <DaySchedule onEvent={jumpTo} />
        </div>
      </section>

      {/* ── Photos, once there are some ── */}
      {festGallery.length > 0 && (
        <section id="gallery" className="stage-bg section overflow-hidden">
          <div className="wrap mb-10"><h2 className="title">Caught at the fest</h2></div>
          <PhotoStage photos={festGallery} />
        </section>
      )}

      {/* ── Questions ── */}
      <section className="section bg-paper">
        <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <h2 className="title">Good to know</h2>
            <p className="mt-3 max-w-[34ch] text-steel">Got a question that isn't here?</p>
            <Link to="/#contact" className="btn btn-ink mt-5">Ask the IEDC team</Link>
          </div>
          <div>
            {answers(forms).map(([q, a]) => (
              <details key={q} className="faq group border-b border-ink/15 first:border-t">
                <summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-4 py-3 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                  {q} <Plus size={19} className="shrink-0 transition-transform duration-300 group-open:rotate-45" aria-hidden="true" />
                </summary>
                <p className="max-w-[60ch] pb-5 leading-relaxed text-steel">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
};

export default FestPage;

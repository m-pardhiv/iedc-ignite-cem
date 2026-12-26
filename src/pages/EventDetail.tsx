import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import EmberField from "@/components/EmberField";
import EventGallery from "@/components/gallery/EventGallery";
import { dateParts, eventPhotos, isStillUpcoming } from "@/lib/eventStyle";
import { photoUrl, type SiteEvent } from "@/lib/eventsData";
import { useSite } from "@/lib/siteContent";
import { usePageScroll } from "@/lib/scroll";

const ease = [0.16, 1, 0.3, 1] as [number, number, number, number];

const Neighbour = ({ event, side }: { event?: SiteEvent; side: "Previous" | "Next" }) => {
  if (!event) return null;
  const next = side === "Next";
  return (
    <Link
      to={`/events/${event.slug}`}
      className={`group flex min-h-[130px] flex-1 flex-col justify-between gap-5 p-7 transition-colors hover:bg-petrol2 focus-visible:!outline-offset-[-8px] md:p-9 ${next ? "items-end text-right" : "items-start"}`}
    >
      <span className="flex items-center gap-2 text-sm font-semibold text-white/75">
        {!next && <ArrowLeft size={16} className="transition-transform duration-300 group-hover:-translate-x-2" />}
        {side}
        {next && <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-2" />}
      </span>
      <span className="display text-lg leading-snug">{event.title}</span>
    </Link>
  );
};

const EventDetail = () => {
  usePageScroll();
  const { slug } = useParams<{ slug: string }>();
  const { events, settled } = useSite();
  const idx = events.findIndex((e) => e.slug === slug), event = events[idx];

  // An event added since this browser last looked is only known once the database answers.
  if (!event && !settled) return <div className="grid min-h-screen place-items-center bg-ink text-white/80" role="status"><Header />Loading…</div>;
  if (!event) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-mist text-ink">
        <Header />
        <h1 className="title">Event Not Found</h1>
        <Link to="/" className="btn btn-flame">Back to Home</Link>
      </div>
    );
  }

  const { day, month, year } = dateParts(event.date);
  const photos = eventPhotos(event), upcoming = isStillUpcoming(event);

  return (
    <div className="min-h-screen bg-mist text-ink">
      <Header />

      <section className="stage-bg overflow-hidden pb-16 pt-28 [--gx:72%] md:pt-36">
        <EmberField count={18} />
        <div className="wrap grid items-center gap-12 lg:grid-cols-[1.25fr_1fr]">
          <motion.div initial={{ y: 30 }} animate={{ y: 0 }} transition={{ duration: 0.7, ease }}>
            <Link to="/events" className="-ml-1 inline-flex min-h-[44px] items-center gap-2 rounded px-1 text-[0.9375rem] font-medium text-white/85 underline-offset-4 hover:underline">
              <ArrowLeft size={16} /> All events
            </Link>
            <h1 className="mt-3 text-[clamp(2rem,3.8vw,3rem)] leading-[1.08]">{event.title}</h1>
            {event.category && <p className="mt-4 text-white/80">{event.category}</p>}
            <div className="display mt-8 flex flex-wrap items-end gap-x-7 gap-y-4">
              <p className="flex items-end gap-3 leading-none">
                <span className="text-[3.5rem] leading-[0.78]">{day}</span>
                <span className="text-sm font-medium leading-tight">{month}<br />{year}</span>
              </p>
              {event.time && <p className="text-base font-medium">{event.time}</p>}
            </div>
          </motion.div>
          <motion.img
            src={photoUrl(event.banner)}
            alt={event.title}
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.9, ease }}
            className="mx-auto max-h-[400px] max-w-full rounded-[10px] object-contain"
          />
        </div>
      </section>

      {(upcoming || photos.length > 0) && (
        <section id="gallery" className="bg-ink pb-20 pt-4 text-white">
          <div className="wrap">
            <h2 className="title">Event Gallery</h2>
            {photos.length > 0
              ? <div className="mt-7"><EventGallery key={event.slug} photos={photos} /></div>
              : <p className="mt-3 text-white/80">Gallery coming soon after the event!</p>}
          </div>
        </section>
      )}

      <section className="section">
        <div className="wrap grid gap-12 lg:grid-cols-[1.7fr_1fr] lg:gap-16">
          <div>
            <h2 className="text-2xl">About This Event</h2>
            <p className="lede mt-3 max-w-[64ch] whitespace-pre-line text-steel">{event.description}</p>

            {event.highlights.length > 0 && <h2 className="mt-12 text-2xl">Key Highlights</h2>}
            <ul className="mt-6">
              {event.highlights.map((h) => (
                <li key={h} className="flex gap-4 border-t border-ink/15 py-3.5 leading-snug">
                  <Check size={17} className="mt-0.5 shrink-0 text-petrol2" aria-hidden="true" />
                  {h}
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4 lg:sticky lg:top-28 lg:self-start">
            {event.guest && (
              <div className="rounded-[14px] bg-white p-6">
                <p className="text-sm font-semibold text-steel">Speaker / Guest</p>
                <p className="display mt-1.5 text-lg leading-snug">{event.guest}</p>
              </div>
            )}
            {event.link && (
              <div className="rounded-[14px] bg-white p-6">
                <h3 className="text-lg">Official Website</h3>
                <p className="mb-5 mt-1.5 text-[0.9375rem] text-steel">Visit the official event website for more details, registration, and guidelines.</p>
                <a href={event.link} target="_blank" rel="noreferrer" className="btn btn-ink w-full">Visit Website <ArrowUpRight size={16} /></a>
              </div>
            )}
            <div className="rounded-[14px] bg-petrol p-6 text-white">
              <h3 className="text-lg">Want to join future events?</h3>
              <p className="mb-5 mt-1.5 text-[0.9375rem] text-white/85">Sign up for IEDC to get notified about upcoming events and opportunities.</p>
              <Link to="/#contact" className="btn btn-flame w-full">Register Now <ArrowRight size={16} /></Link>
            </div>
          </div>
        </div>
      </section>

      <nav className="flex flex-col divide-white/15 bg-petrol pb-6 text-white max-md:divide-y md:flex-row md:divide-x" aria-label="More events">
        <Neighbour event={events[idx - 1]} side="Previous" />
        <Neighbour event={events[idx + 1]} side="Next" />
      </nav>
      <Footer />
    </div>
  );
};

export default EventDetail;

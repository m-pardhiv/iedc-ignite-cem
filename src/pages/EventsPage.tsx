import React from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Calendar } from "lucide-react";
import { pastEventsData } from "@/lib/eventsData";
import Header from "@/components/Header";

// Page transition variants — matches existing EventDetail pattern
const pageVariants = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } },
  exit:    { opacity: 0, y: -16, transition: { duration: 0.3, ease: "easeIn" } },
};

const categoryColors: Record<string, { bg: string; fg: string }> = {
  Inauguration:                     { bg: "#FBBF24", fg: "#1E293B" },
  Networking:                       { bg: "#34D399", fg: "#1E293B" },
  "Networking & Women Empowerment": { bg: "#F472B6", fg: "#1E293B" },
  Hackathon:                        { bg: "#8B5CF6", fg: "#FFFFFF" },
};

const EventsPage: React.FC = () => {
  const navigate = useNavigate();

  // Sort by date — newest first
  const allEvents = [...pastEventsData]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="min-h-screen"
      style={{ background: "#FFFDF5" }}
    >
      <Header />

      {/* Decorative blobs */}
      <div
        className="fixed -top-24 -right-24 w-96 h-96 rounded-full pointer-events-none opacity-10"
        style={{ background: "#8B5CF6" }}
      />
      <div
        className="fixed top-60 -left-20 w-64 h-64 rounded-full pointer-events-none opacity-10"
        style={{ background: "#F472B6" }}
      />

      <div className="relative z-10 max-w-6xl mx-auto px-6 lg:px-8 pt-32 pb-24">

        {/* Back button */}
        <button
          onClick={() => navigate("/")}
          className="flex items-center gap-2 mb-10 font-semibold text-sm transition-all hover:-translate-x-1"
          style={{ color: "#475569", fontFamily: "'Plus Jakarta Sans', sans-serif" }}
        >
          <ArrowLeft size={16} />
          Back to Home
        </button>

        {/* Page heading */}
        <div className="mb-12">
          <div className="flex items-center gap-3 mb-4">
            <span
              className="px-4 py-1.5 text-xs font-bold tracking-widest uppercase rounded-full border-2 border-[#1E293B]"
              style={{ background: "#F472B6", color: "#1E293B", fontFamily: "'Outfit', sans-serif" }}
            >
              All Events
            </span>
          </div>
          <h1
            className="text-4xl md:text-5xl xl:text-6xl font-extrabold leading-[1.05] tracking-tight"
            style={{ fontFamily: "'Outfit', sans-serif", color: "#1E293B" }}
          >
            Every{" "}
            <span style={{ color: "#8B5CF6" }}>Moment</span> We've Built Together
          </h1>
          <p
            className="mt-4 text-[#475569] max-w-xl font-medium"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Browse all our past and upcoming events — from hackathons to networking sessions.
            Click any card to view the full event page.
          </p>
        </div>

        {/* Cards grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {allEvents.map((event, i) => {
            const cfg = categoryColors[event.category] ?? { bg: "#8B5CF6", fg: "#fff" };

            return (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: i * 0.06, ease: [0.23, 1, 0.32, 1] }}
                whileHover={{ y: -6, boxShadow: "8px 8px 0 #1E293B" }}
                onClick={() => navigate(`/events/${event.slug}`)}
                className="relative rounded-2xl border-2 border-[#1E293B] overflow-hidden cursor-pointer bg-white"
                style={{
                  aspectRatio: "3 / 4",
                  boxShadow: "5px 5px 0 #1E293B",
                }}
              >
                {/* Cover image */}
                <img
                  src={event.mainImage}
                  alt={event.title}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                  style={{ objectPosition: event.slug === "foundher" ? "center 10%" : "center" }}
                />

                {/* Gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#1E293B]/90 via-[#1E293B]/30 to-transparent" />

                {/* Upcoming badge */}
                {event.isUpcoming && (
                  <div className="absolute top-3 right-3 z-10">
                    <span
                      className="px-2.5 py-1 rounded-full text-[10px] font-bold border-2 border-[#1E293B]"
                      style={{ background: "#FBBF24", color: "#1E293B", fontFamily: "'Outfit', sans-serif" }}
                    >
                      Upcoming
                    </span>
                  </div>
                )}

                {/* Category badge */}
                <div className="absolute top-3 left-3 z-10">
                  <span
                    className="px-2.5 py-1 rounded-full text-[10px] font-bold border-2 border-[#1E293B]"
                    style={{ background: cfg.bg, color: cfg.fg, fontFamily: "'Outfit', sans-serif" }}
                  >
                    {event.category}
                  </span>
                </div>

                {/* Bottom text */}
                <div className="absolute bottom-0 left-0 right-0 p-4 z-10">
                  <h3
                    className="text-white font-extrabold text-sm md:text-base leading-tight mb-1.5 line-clamp-2"
                    style={{ fontFamily: "'Outfit', sans-serif" }}
                  >
                    {event.title}
                  </h3>
                  <span
                    className="flex items-center gap-1.5 text-white/70 text-[10px] font-semibold"
                    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                  >
                    <Calendar size={10} />
                    {event.date}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>

      </div>
    </motion.div>
  );
};

export default EventsPage;

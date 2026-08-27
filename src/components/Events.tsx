import React from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Calendar } from "lucide-react";
import { pastEventsData } from "@/lib/eventsData";

// Category accent colours — matches site palette
const categoryColors: Record<string, { bg: string; fg: string }> = {
  Inauguration:                     { bg: "#FBBF24", fg: "#1E293B" },
  Networking:                       { bg: "#34D399", fg: "#1E293B" },
  "Networking & Women Empowerment": { bg: "#F472B6", fg: "#1E293B" },
  Hackathon:                        { bg: "#8B5CF6", fg: "#FFFFFF" },
};

const Events = () => {
  const navigate = useNavigate();

  // Sort by date (newest first), show only latest 4
  const latest4 = [...pastEventsData]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 4);

  return (
    <section
      id="events"
      className="relative overflow-hidden"
      style={{ background: "#FFFDF5" }}
    >
      {/* Subtle dot-grid background */}
      <div className="absolute inset-0 dot-pattern opacity-30 pointer-events-none" />

      {/* Decorative blobs */}
      <div
        className="absolute -top-24 -right-24 w-96 h-96 rounded-full pointer-events-none opacity-20"
        style={{ background: "#8B5CF6" }}
      />
      <div
        className="absolute top-40 -left-16 w-56 h-56 rounded-full pointer-events-none opacity-10"
        style={{ background: "#F472B6" }}
      />

      <div className="relative z-10 max-w-6xl mx-auto px-6 lg:px-8 pt-24 pb-28">

        {/* ── Section Header ── */}
        <div className="flex flex-col items-center text-center mb-14">
          <div className="flex items-center gap-3 mb-4">
            <span
              className="px-4 py-1.5 text-xs font-bold tracking-widest uppercase rounded-full border-2 border-[#1E293B]"
              style={{ background: "#F472B6", color: "#1E293B", fontFamily: "'Outfit', sans-serif" }}
            >
              Events
            </span>
          </div>
          <h2
            className="text-4xl md:text-5xl xl:text-6xl font-extrabold leading-[1.05] tracking-tight mb-3"
            style={{ fontFamily: "'Outfit', sans-serif", color: "#1E293B" }}
          >
            What's Happening at IEDC CEM
          </h2>
          <p
            className="text-[#475569] max-w-lg font-medium"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            A glimpse of our latest events. Click any card to explore the full story.
          </p>
        </div>

        {/* ── 4-Card Grid ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-12">
          {latest4.map((event, i) => {
            const cfg = categoryColors[event.category] ?? { bg: "#8B5CF6", fg: "#fff" };

            return (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.08, ease: [0.23, 1, 0.32, 1] }}
                whileHover={{ y: -6, boxShadow: "8px 8px 0 #1E293B" }}
                onClick={() => navigate(`/events/${event.slug}`)}
                className="relative rounded-2xl border-2 border-[#1E293B] overflow-hidden cursor-pointer bg-white flex flex-col"
                style={{
                  aspectRatio: "3 / 4",
                  boxShadow: "5px 5px 0 #1E293B",
                }}
              >
                {/* Image — fills entire card */}
                <img
                  src={event.mainImage}
                  alt={event.title}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-500"
                  style={{ objectPosition: event.slug === "foundher" ? "center 10%" : "center" }}
                />

                {/* Gradient overlay — bottom fade */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#1E293B]/90 via-[#1E293B]/30 to-transparent" />

                {/* Category badge — top left */}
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

        {/* ── View All Events ── */}
        <div className="flex justify-center">
          <motion.button
            onClick={() => navigate("/events")}
            whileHover={{ y: -3, boxShadow: "6px 6px 0 #1E293B" }}
            whileTap={{ scale: 0.97 }}
            className="inline-flex items-center gap-3 px-8 py-3.5 rounded-full border-2 border-[#1E293B] font-bold text-sm"
            style={{
              background: "#8B5CF6",
              color: "#fff",
              fontFamily: "'Outfit', sans-serif",
              boxShadow: "4px 4px 0 #1E293B",
            }}
          >
            View All Events
            <span className="w-6 h-6 bg-white rounded-full flex items-center justify-center">
              <ArrowRight size={12} style={{ color: "#8B5CF6" }} />
            </span>
          </motion.button>
        </div>

      </div>
    </section>
  );
};

export default Events;

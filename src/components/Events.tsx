import React, { useState, useEffect } from "react";
import { Calendar, Clock, Users, ChevronRight, ChevronLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { pastEventsData } from "@/lib/eventsData";

// Category accent colors — matches site palette
const categoryColors: Record<string, { bg: string; fg: string }> = {
  Inauguration:                     { bg: "#FBBF24", fg: "#1E293B" },
  Networking:                       { bg: "#34D399", fg: "#1E293B" },
  "Networking & Women Empowerment": { bg: "#F472B6", fg: "#1E293B" },
  Hackathon:                        { bg: "#8B5CF6", fg: "#FFFFFF" },
};

const Events = () => {
  const navigate = useNavigate();
  const [activeIdx, setActiveIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const nextEvent = () => setActiveIdx((prev) => (prev + 1) % pastEventsData.length);
  const prevEvent = () => setActiveIdx((prev) => (prev - 1 + pastEventsData.length) % pastEventsData.length);

  // Auto-rotate effect
  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % pastEventsData.length);
    }, 4500); // 4.5 seconds per slide
    return () => clearInterval(interval);
  }, [isPaused]);

  return (
    <section
      id="events"
      className="relative overflow-hidden"
      style={{ background: "#FFFDF5" }}
    >
      {/* Subtle dot-grid background */}
      <div className="absolute inset-0 dot-pattern opacity-30 pointer-events-none" />

      {/* ── Top decorative blobs ── */}
      <div
        className="absolute -top-24 -right-24 w-96 h-96 rounded-full pointer-events-none opacity-20"
        style={{ background: "#8B5CF6" }}
      />
      <div
        className="absolute top-40 -left-16 w-56 h-56 rounded-full pointer-events-none opacity-10"
        style={{ background: "#F472B6" }}
      />

      <div className="relative z-10 max-w-6xl mx-auto px-6 lg:px-8 pt-24 pb-28 flex flex-col items-center">
        {/* ── Section Header ── */}
        <div className="flex flex-col items-center text-center mb-10">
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
            What's Happening at IEDC
          </h2>
          <p
            className="text-[#475569] max-w-lg font-medium"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Explore the highlights and photo galleries from our past sessions. Click a card or use the arrows to navigate through the stack.
          </p>
        </div>

        {/* ── Rotating Stack Container ── */}
        <div 
          className="relative w-full max-w-[950px] h-[650px] sm:h-[680px] md:h-[480px] lg:h-[480px] flex justify-center mt-4"
          style={{ perspective: "1500px" }}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          <AnimatePresence mode="popLayout">
            {pastEventsData.map((event, i) => {
              const offset = (i - activeIdx + pastEventsData.length) % pastEventsData.length;
              const isActive = offset === 0;
              const isVisible = offset < 4; // Show up to 4 cards in the stack

              if (!isVisible && !isActive) return null;

              const cfg = categoryColors[event.category] ?? { bg: "#8B5CF6", fg: "#fff" };
              
              // 3D "Oil Drum" Rolling Effect
              const rotateX = offset * 12; // Degrees (tilting back)
              const translateY = -offset * 40; // Moving up
              const translateZ = -offset * 120; // Moving backwards in 3D space
              const scale = 1; 
              const zIndex = 50 - offset;
              const opacity = isActive ? 1 : Math.max(0, 1 - offset * 0.25);
              const blur = isActive ? 0 : offset * 2.5;

              return (
                <motion.div
                  key={event.id}
                  layout
                  initial={{ opacity: 0, rotateX: 60, y: 150, z: -300 }}
                  animate={{
                    scale,
                    y: translateY,
                    z: translateZ,
                    rotateX: rotateX,
                    zIndex,
                    opacity,
                    filter: `blur(${blur}px)`,
                  }}
                  exit={{ opacity: 0, rotateX: -30, y: -100, z: 200, filter: "blur(10px)", transition: { duration: 0.3 } }}
                  transition={{ duration: 0.7, ease: [0.23, 1, 0.32, 1] }}
                  className="absolute top-0 w-full rounded-3xl border-2 border-[#1E293B] overflow-hidden bg-white cursor-pointer"
                  style={{
                    boxShadow: isActive ? "12px 12px 0 #1E293B" : "none",
                    transformOrigin: "center center",
                    pointerEvents: isActive ? "auto" : "auto", 
                    height: '100%',
                    transformStyle: "preserve-3d"
                  }}
                  onClick={() => {
                    if (!isActive) setActiveIdx(i);
                  }}
                  whileHover={
                    isActive
                      ? { y: translateY - 4, boxShadow: "14px 14px 0 #1E293B" }
                      : { y: translateY + 5, z: translateZ + 20, rotateX: rotateX - 2, filter: `blur(${Math.max(0, blur - 1.5)}px)` }
                  }
                >
                  <div className="flex flex-col md:flex-row h-full">
                    {/* Left — large image */}
                    <div className="relative md:w-[320px] lg:w-[400px] flex-shrink-0 h-[220px] md:h-full overflow-hidden">
                      <img
                        src={event.mainImage}
                        alt={event.title}
                        className="w-full h-full object-cover transition-transform duration-700"
                        style={{
                          objectPosition: event.slug === "foundher" ? "center 10%" : "center",
                          transform: isActive ? "scale(1.02)" : "scale(1)",
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#1E293B]/60 to-transparent md:bg-gradient-to-r md:from-transparent md:to-white/10" />
                      
                      {/* Category badge */}
                      <div className="absolute top-4 left-4 z-10">
                        <span
                          className="px-3 py-1 rounded-full text-[10px] md:text-xs font-bold border-2 border-[#1E293B]"
                          style={{ background: cfg.bg, color: cfg.fg, fontFamily: "'Outfit', sans-serif" }}
                        >
                          {event.category}
                        </span>
                      </div>
                    </div>

                    {/* Right — content */}
                    <div className="flex-1 p-5 md:p-8 lg:p-10 flex flex-col justify-between overflow-y-auto">
                      <div className="space-y-4">
                        {/* Meta row */}
                        <div className="flex flex-wrap gap-2 text-[10px] md:text-xs font-bold text-[#64748B]">
                          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 border-[#E2E8F0] bg-[#F8FAFC]">
                            <Calendar size={12} style={{ color: "#8B5CF6" }} />
                            {event.date}
                          </span>
                          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 border-[#E2E8F0] bg-[#F8FAFC]">
                            <Clock size={12} style={{ color: "#F472B6" }} />
                            {event.time}
                          </span>
                          {event.guest && (
                            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 border-[#E2E8F0] bg-[#F8FAFC]">
                              <Users size={12} style={{ color: "#34D399" }} />
                              {event.guest.split(",")[0]}
                            </span>
                          )}
                        </div>

                        <h3
                          className="text-xl md:text-2xl lg:text-3xl font-extrabold leading-tight"
                          style={{ fontFamily: "'Outfit', sans-serif", color: "#1E293B" }}
                        >
                          {event.title}
                        </h3>

                        <p
                          className="text-xs md:text-sm leading-relaxed max-w-xl line-clamp-3"
                          style={{ color: "#475569", fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                        >
                          {event.description}
                        </p>

                        {/* Highlights */}
                        <ul className="grid sm:grid-cols-2 gap-3">
                          {event.highlights.slice(0, 4).map((h, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span
                                className="w-4 h-4 md:w-5 md:h-5 rounded-full flex items-center justify-center flex-shrink-0 border-2 border-[#1E293B] text-[9px] md:text-[10px] font-bold mt-0.5"
                                style={{ background: "#8B5CF6", color: "#fff", fontFamily: "'Outfit', sans-serif" }}
                              >
                                {idx + 1}
                              </span>
                              <span
                                className="text-[10px] md:text-xs leading-snug line-clamp-2"
                                style={{ color: "#475569", fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                              >
                                {h}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-6 pb-2">
                        <motion.button
                          onClick={(e) => {
                            e.stopPropagation(); // prevent card click
                            if (isActive) {
                              navigate(`/events/${event.slug}`);
                            } else {
                              setActiveIdx(i);
                            }
                          }}
                          whileHover={{ y: -2, boxShadow: "4px 4px 0 #1E293B" }}
                          whileTap={{ scale: 0.96 }}
                          className="inline-flex items-center gap-2 px-6 py-2.5 md:py-3 rounded-full border-2 border-[#1E293B] font-bold text-[11px] md:text-sm transition-all"
                          style={{
                            background: isActive ? "#8B5CF6" : "#E2E8F0",
                            color: isActive ? "#fff" : "#475569",
                            boxShadow: "3px 3px 0 #1E293B",
                            fontFamily: "'Outfit', sans-serif",
                          }}
                        >
                          {isActive ? "View Full Details" : "Bring to Front"}
                          <ChevronRight size={14} />
                        </motion.button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {/* ── Navigation Controls ── */}
        <div className="mt-14 flex items-center gap-4 z-50 relative">
          <motion.button
            whileHover={{ scale: 1.1, backgroundColor: "#F8FAFC" }}
            whileTap={{ scale: 0.9 }}
            onClick={prevEvent}
            className="w-10 h-10 md:w-12 md:h-12 rounded-full border-2 border-[#1E293B] flex items-center justify-center bg-white shadow-[4px_4px_0_#1E293B] transition-colors"
          >
            <ChevronLeft className="text-[#1E293B] w-5 h-5" />
          </motion.button>
          
          <div className="flex gap-2">
            {pastEventsData.map((_, i) => (
              <button
                key={i}
                onClick={() => setActiveIdx(i)}
                className={`w-2.5 h-2.5 rounded-full border border-[#1E293B] transition-all duration-300 ${
                  activeIdx === i ? "bg-[#8B5CF6] scale-125" : "bg-white"
                }`}
              />
            ))}
          </div>

          <motion.button
            whileHover={{ scale: 1.1, backgroundColor: "#F8FAFC" }}
            whileTap={{ scale: 0.9 }}
            onClick={nextEvent}
            className="w-10 h-10 md:w-12 md:h-12 rounded-full border-2 border-[#1E293B] flex items-center justify-center bg-white shadow-[4px_4px_0_#1E293B] transition-colors"
          >
            <ChevronRight className="text-[#1E293B] w-5 h-5" />
          </motion.button>
        </div>
      </div>
    </section>
  );
};

export default Events;


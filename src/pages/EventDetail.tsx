import React, { useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft, Calendar, Clock, Users, Award, Sparkles, ArrowRight,
} from 'lucide-react';
import { getEventBySlug, pastEventsData } from '@/lib/eventsData';
import Header from '@/components/Header';
import MasonryGallery from '@/components/MasonryGallery';

// Page transition wrapper
const pageVariants = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } },
  exit:    { opacity: 0, y: -16, transition: { duration: 0.3, ease: 'easeIn' } },
};

const EventDetail: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const event = getEventBySlug(slug ?? '');

  // Scroll to top on mount
  useEffect(() => { window.scrollTo(0, 0); }, [slug]);

  if (!event) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center" style={{ background: '#FFFDF5' }}>
        <h1 className="text-3xl font-bold mb-4" style={{ fontFamily: "'Outfit', sans-serif", color: '#1E293B' }}>
          Event Not Found
        </h1>
        <button
          onClick={() => navigate('/')}
          className="btn-candy"
        >
          Back to Home
        </button>
      </div>
    );
  }

  // Find adjacent events
  const idx = pastEventsData.findIndex((e) => e.slug === slug);
  const prevEvent = idx > 0 ? pastEventsData[idx - 1] : null;
  const nextEvent = idx < pastEventsData.length - 1 ? pastEventsData[idx + 1] : null;

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="min-h-screen"
      style={{ background: '#FFFDF5' }}
    >
      <Header />

      {/* Hero image with overlay */}
      <div className="relative w-full h-[50vh] md:h-[60vh] overflow-hidden mt-16">
        <img
          src={event.mainImage}
          alt={event.title}
          className="w-full h-full object-cover"
          style={{ willChange: 'transform' }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1E293B]/80 via-[#1E293B]/30 to-transparent" />

        {/* Back button */}
        <div className="absolute top-6 left-6 z-10">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 px-4 py-2 rounded-full border-2 border-white/40 bg-white/10 backdrop-blur-sm text-white text-sm font-semibold hover:bg-white/20 transition-all"
          >
            <ArrowLeft size={16} />
            Home
          </button>
        </div>

        {/* Category badge */}
        <div className="absolute bottom-8 left-6 right-6 z-10">
          <span className="inline-block px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest border-2 border-white/40 text-white bg-white/10 backdrop-blur-sm mb-4">
            {event.category}
          </span>
          <h1
            className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white leading-tight"
            style={{ fontFamily: "'Outfit', sans-serif", textShadow: '0 2px 20px rgba(0,0,0,0.3)' }}
          >
            {event.title}
          </h1>
        </div>
      </div>

      {/* Main content */}
      <div className="max-w-5xl mx-auto px-6 lg:px-8 py-16">
        <div className="grid md:grid-cols-3 gap-10">

          {/* Left: description + highlights */}
          <div className="md:col-span-2 space-y-10">
            {/* Meta row */}
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-2 px-4 py-2 rounded-full border-2 border-[#1E293B] bg-white shadow-pop-sm">
                <Calendar size={14} style={{ color: '#8B5CF6' }} />
                <span className="text-sm font-semibold" style={{ fontFamily: "'Outfit', sans-serif", color: '#1E293B' }}>
                  {event.date}
                </span>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 rounded-full border-2 border-[#1E293B] bg-white shadow-pop-sm">
                <Clock size={14} style={{ color: '#F472B6' }} />
                <span className="text-sm font-semibold" style={{ fontFamily: "'Outfit', sans-serif", color: '#1E293B' }}>
                  {event.time}
                </span>
              </div>
            </div>

            {/* Description */}
            <div>
              <h2
                className="text-2xl font-bold mb-4"
                style={{ fontFamily: "'Outfit', sans-serif", color: '#1E293B' }}
              >
                About This Event
              </h2>
              <p
                className="text-lg leading-relaxed"
                style={{ color: '#475569', fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                {event.description}
              </p>
            </div>

            {/* Highlights */}
            <div>
              <div className="flex items-center gap-2 mb-6">
                <Award size={18} style={{ color: '#8B5CF6' }} />
                <h3
                  className="text-lg font-bold uppercase tracking-wider"
                  style={{ fontFamily: "'Outfit', sans-serif", color: '#8B5CF6' }}
                >
                  Key Highlights
                </h3>
              </div>
              <ul className="space-y-4">
                {event.highlights.map((highlight, i) => (
                  <motion.li
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2 + i * 0.08, duration: 0.4 }}
                    className="flex items-start gap-3"
                  >
                    <span
                      className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 border-2 border-[#1E293B] text-xs font-bold mt-0.5"
                      style={{ background: '#8B5CF6', color: 'white', fontFamily: "'Outfit', sans-serif" }}
                    >
                      {i + 1}
                    </span>
                    <span className="text-base leading-relaxed" style={{ color: '#475569' }}>
                      {highlight}
                    </span>
                  </motion.li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right: sidebar */}
          <div className="space-y-6">
            {/* Guest card */}
            {event.guest && (
              <div
                className="p-6 rounded-2xl border-2 border-[#1E293B] bg-white"
                style={{ boxShadow: '6px 6px 0 #8B5CF6' }}
              >
                <div className="flex items-center gap-2 mb-3">
                  <Users size={16} style={{ color: '#8B5CF6' }} />
                  <span className="text-xs font-bold uppercase tracking-widest" style={{ color: '#94a3b8' }}>
                    Speaker / Guest
                  </span>
                </div>
                <p className="font-bold text-base" style={{ color: '#1E293B', fontFamily: "'Outfit', sans-serif" }}>
                  {event.guest}
                </p>
              </div>
            )}

            {/* External Link */}
            {event.externalLink && (
              <div
                className="p-6 rounded-2xl border-2 border-[#1E293B] bg-white"
                style={{ boxShadow: '6px 6px 0 #10B981' }}
              >
                <h4 className="font-bold text-lg mb-2 text-[#1E293B]" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  Official Website
                </h4>
                <p className="text-[#475569] text-sm mb-4">
                  Visit the official event website for more details, registration, and guidelines.
                </p>
                <button
                  onClick={() => window.open(event.externalLink, '_blank')}
                  className="w-full flex items-center justify-center gap-2 px-6 py-3 font-bold rounded-full border-2 border-[#1E293B] text-white bg-[#10B981] text-sm transition-all hover:-translate-y-0.5"
                  style={{ fontFamily: "'Outfit', sans-serif", boxShadow: '3px 3px 0 #1E293B' }}
                >
                  Visit Website
                  <ArrowRight size={14} />
                </button>
              </div>
            )}

            {/* Register CTA */}
            <div
              className="p-6 rounded-2xl border-2 border-[#1E293B]"
              style={{ background: '#8B5CF6', boxShadow: '6px 6px 0 #1E293B' }}
            >
              <h4 className="text-white font-bold text-lg mb-2" style={{ fontFamily: "'Outfit', sans-serif" }}>
                Want to join future events?
              </h4>
              <p className="text-white/80 text-sm mb-4">
                Sign up for IEDC to get notified about upcoming events and opportunities.
              </p>
              <button
                onClick={() => { navigate('/'); setTimeout(() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' }), 300); }}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 font-bold rounded-full border-2 border-white text-[#8B5CF6] bg-white text-sm transition-all hover:-translate-y-0.5"
                style={{ fontFamily: "'Outfit', sans-serif" }}
              >
                Register Now
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* Gallery Section */}
        {event.isUpcoming ? (
          <div className="mt-20 flex flex-col items-center justify-center p-12 border-2 border-dashed border-[#CBD5E1] rounded-3xl bg-white/50">
            <h2
              className="text-3xl font-bold mb-2 text-center"
              style={{ fontFamily: "'Outfit', sans-serif", color: '#1E293B' }}
            >
              Event Gallery
            </h2>
            <p className="text-[#64748B] font-medium" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              Gallery coming soon after the event!
            </p>
          </div>
        ) : event.galleryImages && event.galleryImages.length > 0 && (
          <div className="mt-20">
            <h2
              className="text-3xl font-bold mb-8 text-center"
              style={{ fontFamily: "'Outfit', sans-serif", color: '#1E293B' }}
            >
              Event Gallery
            </h2>
            <MasonryGallery items={event.galleryImages} />
          </div>
        )}

        {/* Prev / Next navigation */}

        {(prevEvent || nextEvent) && (
          <div className="mt-20 pt-10 border-t-2 border-[#E2E8F0] grid md:grid-cols-2 gap-6">
            {prevEvent ? (
              <button
                onClick={() => navigate(`/events/${prevEvent.slug}`)}
                className="group flex items-center gap-4 p-5 rounded-2xl border-2 border-[#1E293B] bg-white text-left transition-all hover:-translate-y-1"
                style={{ boxShadow: '4px 4px 0 #1E293B' }}
              >
                <ArrowLeft size={18} style={{ color: '#8B5CF6' }} />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: '#94a3b8' }}>
                    Previous
                  </p>
                  <p className="font-bold text-sm leading-tight" style={{ color: '#1E293B', fontFamily: "'Outfit', sans-serif" }}>
                    {prevEvent.title}
                  </p>
                </div>
              </button>
            ) : <div />}

            {nextEvent ? (
              <button
                onClick={() => navigate(`/events/${nextEvent.slug}`)}
                className="group flex items-center gap-4 p-5 rounded-2xl border-2 border-[#1E293B] bg-white text-right justify-end transition-all hover:-translate-y-1 md:ml-auto w-full"
                style={{ boxShadow: '4px 4px 0 #1E293B' }}
              >
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: '#94a3b8' }}>
                    Next
                  </p>
                  <p className="font-bold text-sm leading-tight" style={{ color: '#1E293B', fontFamily: "'Outfit', sans-serif" }}>
                    {nextEvent.title}
                  </p>
                </div>
                <ArrowRight size={18} style={{ color: '#8B5CF6' }} />
              </button>
            ) : <div />}
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default EventDetail;

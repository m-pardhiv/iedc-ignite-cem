import React, { useState, useEffect, useRef } from 'react';
import { Plus, Minus, ArrowRight, Rocket, BookOpen, Handshake, Code } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const isMobile = () =>
  typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches;

/* ── Program accent config ─────────────────────────────────── */
const programConfig = [
  {
    title: 'Startup Incubation',
    duration: '6–12 months',
    description:
      'Comprehensive support for early-stage startups including mentorship, workspace, and funding opportunities.',
    features: ['Dedicated workspace', '1:1 mentorship', 'Funding connections', 'Legal support'],
    icon: Rocket,
    accentBg: '#EDE9FE',
    accentColor: '#8B5CF6',
    badgeBg: '#8B5CF6',
    badgeFg: '#FFFFFF',
  },
  {
    title: 'Entrepreneur Bootcamp',
    duration: '3 months',
    description:
      'Intensive program covering all aspects of entrepreneurship from ideation to business model validation.',
    features: ['Weekly workshops', 'Industry experts', 'Peer networking', 'Demo day'],
    icon: BookOpen,
    accentBg: '#FDF2FF',
    accentColor: '#F472B6',
    badgeBg: '#F472B6',
    badgeFg: '#1E293B',
  },
  {
    title: 'Mentorship Program',
    duration: 'Ongoing',
    description:
      'Connect with successful entrepreneurs and industry leaders for personalized guidance and support.',
    features: ['Expert mentors', 'Monthly sessions', 'Industry insights', 'Network access'],
    icon: Handshake,
    accentBg: '#FFFBEB',
    accentColor: '#D97706',
    badgeBg: '#FBBF24',
    badgeFg: '#1E293B',
  },
  {
    title: 'Tech Innovation Lab',
    duration: '4 months',
    description:
      'Focus on technology-driven solutions with access to cutting-edge tools and resources.',
    features: ['Latest tech stack', 'Research support', 'Patent guidance', 'Tech partnerships'],
    icon: Code,
    accentBg: '#ECFDF5',
    accentColor: '#059669',
    badgeBg: '#34D399',
    badgeFg: '#1E293B',
  },
];

// Entry offsets — rows alternate left/right convergence
const rowOffsets = [-80, 80, -80, 80];

const Programs = () => {
  const navigate = useNavigate();
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const rowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const headerRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const mobile = isMobile();
    
    // Header section fade+slide
    if (headerRef.current) {
      gsap.fromTo(headerRef.current,
        { opacity: 0, y: 40 },
        { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out',
          scrollTrigger: { trigger: headerRef.current, start: 'top 85%', toggleActions: 'play none none reverse' }
        }
      );
    }

    // Each accordion row — entrance animation
    if (rowRefs.current.length) {
      gsap.fromTo(rowRefs.current,
        {
          x: (i) => (mobile ? rowOffsets[i] * 0.3 : rowOffsets[i]),
          y: mobile ? 20 : 40,
          opacity: 0,
        },
        {
          x: 0,
          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.1,
          ease: 'elastic.out(1, 0.6)',
          scrollTrigger: {
            trigger: rowRefs.current[0]?.parentElement,
            start: 'top 85%',
            toggleActions: 'play none none reverse',
          }
        }
      );
    }

    return () => {
      ScrollTrigger.getAll().forEach(t => t.kill());
    };
  }, []);

  return (
    <section id="programs" className="py-24 relative overflow-hidden" style={{ background: '#FFFDF5' }}>
      {/* BG decorative accent blob */}
      <div
        className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[600px] h-48 opacity-10 pointer-events-none rounded-full"
        style={{ background: '#8B5CF6', filter: 'blur(60px)' }}
      />

      <div className="relative z-10 max-w-6xl mx-auto px-6 lg:px-8">

        {/* Header row */}
        <div ref={headerRef} className="flex flex-col lg:flex-row gap-12 lg:gap-24 mb-16" style={{ opacity: 0 }}>
          <div className="lg:w-2/5">
            {/* Section label */}
            <div className="flex items-center gap-3 mb-6">
              <span
                className="px-4 py-1.5 text-xs font-bold tracking-widest uppercase rounded-full border-2 border-[#1E293B]"
                style={{ background: '#FBBF24', fontFamily: "'Outfit', sans-serif" }}
              >
                Initiatives
              </span>
            </div>

            <h2
              className="text-4xl md:text-5xl xl:text-6xl font-extrabold leading-[1.05] tracking-tight mb-6"
              style={{ fontFamily: "'Outfit', sans-serif", color: '#1E293B' }}
            >
              Core
              <br />
              <span style={{ color: '#8B5CF6' }}>Programs</span>
            </h2>

            <p className="text-base leading-relaxed mb-8" style={{ color: '#475569', fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              Proven methodologies backed by years of experience in nurturing
              successful entrepreneurs. Apply to find the right fit for your venture.
            </p>

            <motion.button
              ref={btnRef}
              onClick={() => navigate('/register')}
              whileHover={{ y: -3, boxShadow: '6px 6px 0 #1E293B' }}
              whileTap={{ scale: 0.97 }}
              className="btn-candy text-sm px-6 py-3"
            >
              Apply Now
              <span className="w-6 h-6 bg-white rounded-full flex items-center justify-center">
                <ArrowRight size={12} style={{ color: '#8B5CF6' }} />
              </span>
            </motion.button>
          </div>

          {/* Accordion */}
          <div className="lg:w-3/5">
            <div className="border-t-2 border-[#E2E8F0]">
              {programConfig.map((program, index) => {
                const isOpen = openIndex === index;
                const Icon = program.icon;

                return (
                  <div
                    key={index}
                    ref={(el) => { rowRefs.current[index] = el; }}
                    className="border-b-2 border-[#E2E8F0]"
                    style={{ willChange: 'transform, opacity' }}
                  >
                    <button
                      className="w-full py-7 flex items-center justify-between text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] group"
                      onClick={() => setOpenIndex(isOpen ? null : index)}
                      aria-expanded={isOpen}
                    >
                      <div className="flex items-center gap-4">
                        {/* Icon bubble */}
                        <motion.div
                          whileHover={{ rotate: [0, -10, 10, 0] }}
                          transition={{ duration: 0.4 }}
                          className="w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center border-2 border-[#1E293B] transition-all duration-200"
                          style={{ background: isOpen ? program.badgeBg : program.accentBg }}
                        >
                          <Icon
                            size={18}
                            strokeWidth={2.5}
                            style={{ color: isOpen ? program.badgeFg : program.accentColor }}
                          />
                        </motion.div>

                        <h3
                          className="text-xl md:text-2xl font-bold transition-colors"
                          style={{
                            fontFamily: "'Outfit', sans-serif",
                            color: isOpen ? program.accentColor : '#1E293B',
                          }}
                        >
                          {program.title}
                        </h3>
                      </div>

                      {/* Plus/minus in a circle */}
                      <motion.div
                        animate={{ rotate: isOpen ? 180 : 0 }}
                        transition={{ duration: 0.25 }}
                        className="w-9 h-9 rounded-full border-2 border-[#1E293B] flex items-center justify-center flex-shrink-0"
                        style={{ background: isOpen ? '#1E293B' : 'transparent', color: isOpen ? 'white' : '#1E293B' }}
                      >
                        {isOpen ? <Minus size={16} strokeWidth={2.5} /> : <Plus size={16} strokeWidth={2.5} />}
                      </motion.div>
                    </button>

                    <AnimatePresence>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.3, ease: 'easeInOut' }}
                          className="overflow-hidden"
                        >
                          <div className="pb-7 ml-14 pr-4 flex flex-col md:flex-row gap-8">
                            <div className="md:w-1/2">
                              <span
                                className="inline-block px-3 py-1.5 rounded-full border-2 border-[#1E293B] text-xs font-bold mb-4"
                                style={{ background: program.badgeBg, color: program.badgeFg, fontFamily: "'Outfit', sans-serif" }}
                              >
                                {program.duration}
                              </span>
                              <p className="text-sm leading-relaxed" style={{ color: '#475569' }}>
                                {program.description}
                              </p>
                            </div>
                            <div className="md:w-1/2">
                              <h4 className="text-xs font-bold tracking-widest uppercase mb-4" style={{ color: '#94a3b8' }}>
                                Key Features
                              </h4>
                              <ul className="space-y-2.5">
                                {program.features.map((feature, fi) => (
                                  <motion.li
                                    key={fi}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: fi * 0.07 }}
                                    className="flex items-center gap-3 text-sm font-medium"
                                    style={{ color: '#1E293B' }}
                                  >
                                    <span
                                      className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 border-2 border-[#1E293B] text-xs font-bold"
                                      style={{ background: program.badgeBg, color: program.badgeFg }}
                                    >
                                      ✓
                                    </span>
                                    {feature}
                                  </motion.li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>
    </section>
  );
};

export default Programs;

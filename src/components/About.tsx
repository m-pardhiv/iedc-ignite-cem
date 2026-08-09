import React, { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'framer-motion';
import { pastEventsData } from '@/lib/eventsData';
import { ThreeDMarquee } from "@/components/ui/3d-marquee";

gsap.registerPlugin(ScrollTrigger);

const isMobile = () =>
  typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches;

const About = () => {
  const stats = [
    { value: '02',    label: 'Startups Incubated',  bg: '#EDE9FE', from: { x: -60, y: 40, rotate: -8  } },
    { value: '₹50k+', label: 'Funding Facilitated', bg: '#FDF2FF', from: { x: 60,  y: 60, rotate:  6  } },
    { value: '85%',   label: 'Success Rate',         bg: '#ECFDF5', from: { x: -40, y: 80, rotate: -5  } },
    { value: '50+',   label: 'Industry Partners',    bg: '#FFFBEB', from: { x: 50,  y: 50, rotate:  10 } },
  ];

  const statRefs  = useRef<(HTMLDivElement | null)[]>([]);
  const headRef   = useRef<HTMLDivElement>(null);
  const bodyRef   = useRef<HTMLDivElement>(null);

  const labelRef   = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mobile = isMobile();

    // Label fade
    if (labelRef.current) {
      gsap.fromTo(labelRef.current,
        { opacity: 0, x: -30 },
        { opacity: 1, x: 0, duration: 0.6, ease: 'power2.out',
          scrollTrigger: { trigger: labelRef.current, start: 'top 85%', toggleActions: 'play none none reverse' }
        }
      );
    }

    // Heading + body
    [headRef, bodyRef].forEach((ref, j) => {
      if (!ref.current) return;
      gsap.fromTo(ref.current,
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 0.7, delay: j * 0.12, ease: 'power3.out',
          scrollTrigger: { trigger: ref.current, start: 'top 85%', toggleActions: 'play none none reverse' }
        }
      );
    });

    // StatCards — entrance animation
    if (statRefs.current.length) {
      gsap.fromTo(statRefs.current,
        { 
          y: mobile ? 40 : 80, 
          opacity: 0, 
          scale: 0.8,
          rotate: (i) => stats[i].from.rotate * 0.5 
        },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          rotate: 0,
          duration: 0.8,
          stagger: 0.1,
          ease: 'back.out(1.2)',
          scrollTrigger: {
            trigger: statRefs.current[0]?.parentElement,
            start: 'top 85%',
            toggleActions: 'play none none reverse',
          }
        }
      );
    }

    // Prepare masonry items
    const masonryItems = pastEventsData.flatMap(event => event.galleryImages).map((g) => ({
      id:     g.id,
      img:    g.img,
      height: g.height,
      title:  g.title,
    }));

    return () => {
      ScrollTrigger.getAll().forEach(t => t.kill());
    };
  }, []);

  return (
    <section id="about" className="py-24 relative overflow-hidden" style={{ background: '#FFFDF5' }}>
      {/* Background accent shapes */}
      <div
        className="absolute top-0 right-0 w-64 h-64 rounded-full opacity-30 pointer-events-none"
        style={{ background: '#F472B6', transform: 'translate(30%, -30%)' }}
      />
      <div
        className="absolute bottom-0 left-0 w-48 h-48 opacity-20 pointer-events-none"
        style={{ background: '#8B5CF6', transform: 'translate(-30%, 30%)', borderRadius: '30% 70% 70% 30% / 30% 30% 70% 70%' }}
      />

      <div className="relative z-10 max-w-6xl mx-auto px-6 lg:px-8">

        {/* Section label */}
        <div ref={labelRef} className="flex items-center gap-3 mb-6" style={{ opacity: 0 }}>
          <span
            className="px-4 py-1.5 text-xs font-bold tracking-widest uppercase rounded-full border-2 border-[#1E293B]"
            style={{ background: '#8B5CF6', color: 'white', fontFamily: "'Outfit', sans-serif" }}
          >
            Who We Are
          </span>
        </div>

        {/* Heading + Body */}
        <div className="flex flex-col lg:flex-row gap-12 lg:gap-20 items-start mb-16">
          <div ref={headRef} className="lg:w-1/2" style={{ opacity: 0 }}>
            <h2
              className="text-4xl md:text-5xl xl:text-6xl font-extrabold leading-[1.05] tracking-tight mb-0"
              style={{ fontFamily: "'Outfit', sans-serif", color: '#1E293B' }}
            >
              Driving Real{' '}
              <span
                className="px-2 py-0.5 rounded-lg inline-block"
                style={{ background: '#FBBF24', color: '#1E293B' }}
              >
                Impact
              </span>{' '}
              for Student Founders
            </h2>
          </div>

          <div ref={bodyRef} className="lg:w-1/2 pt-2" style={{ opacity: 0 }}>
            <p
              className="text-lg leading-relaxed"
              style={{ color: '#475569', fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              Since our inception, IEDC has been at the forefront of promoting
              entrepreneurship and innovation at College of Engineering Muttathara.
              We bridge the gap between academic learning and real-world business
              challenges — ensuring students are equipped to launch ventures that matter.
            </p>
          </div>
        </div>

        {/* Stats Grid — scattered-to-converge */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-20" style={{ overflow: 'visible' }}>
          {stats.map((s, i) => (
            <motion.div
              key={s.label}
              ref={(el) => { statRefs.current[i] = el; }}
              whileHover={{ y: -6, scale: 1.04 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              className="p-6 rounded-2xl border-2 border-[#1E293B] shadow-pop flex flex-col gap-1"
              style={{ background: s.bg, willChange: 'transform, opacity' }}
            >
              <span
                className="text-3xl xl:text-4xl font-extrabold leading-none"
                style={{ fontFamily: "'Outfit', sans-serif", color: '#1E293B' }}
              >
                {s.value}
              </span>
              <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '#64748B' }}>
                {s.label}
              </span>
            </motion.div>
          ))}
        </div>

        {/* Photo Wall (Masonry Gallery) */}
        {/* Photo Wall (3D Marquee) */}
        <div className="w-full mt-8">
          <ThreeDMarquee
            images={[
              "/images/leaders/WhatsApp Image 2026-08-08 at 3.08.26 PM.jpeg",
              "/images/leaders/WhatsApp Image 2026-08-08 at 3.08.27 PM.jpeg",
              "/images/leaders/WhatsApp Image 2026-08-08 at 3.08.29 PM (1).jpeg",
              "/images/leaders/WhatsApp Image 2026-08-08 at 3.08.29 PM.jpeg",
              "/images/leaders/WhatsApp Image 2026-08-08 at 3.08.30 PM (1).jpeg",
              "/images/leaders/WhatsApp Image 2026-08-08 at 3.08.30 PM.jpeg",
              "/images/leaders/WhatsApp Image 2026-08-08 at 3.08.31 PM.jpeg",
              "/images/leaders/WhatsApp Image 2026-08-08 at 3.16.50 PM.jpeg",
              "/images/leaders/WhatsApp Image 2026-08-08 at 3.16.51 PM.jpeg",
              "/images/leaders/WhatsApp Image 2026-08-08 at 3.16.52 PM (1).jpeg",
              "/images/leaders/WhatsApp Image 2026-08-08 at 3.16.52 PM.jpeg"
            ]}
          />
        </div>

      </div>
    </section>
  );
};

export default About;

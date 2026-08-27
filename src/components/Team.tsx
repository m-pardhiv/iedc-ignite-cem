import React, { useEffect, useRef } from 'react';
import { Linkedin } from 'lucide-react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'framer-motion';
import rahulvk from '../assets/images/rahul.jpg';
import ishma from '../assets/images/ishma.jpg';
import pardhiv from '../assets/images/pardhiv.jpg';
import dany from '../assets/images/dany.jpg';
import aman from '../assets/images/AMAN.jpg';
import suhail from '../assets/images/suhail.jpg';
import niveditha from '../assets/images/niveditha.jpg';
import gaori from '../assets/images/gaori.jpg';
import abhin from '../assets/images/abhin.jpg';
import akhil from '../assets/images/akhil.jpg';
import sajiImg from '../assets/images/SAJI.jpg';
import ameeraImg from '../assets/images/Ameera-Beegum.jpg';

gsap.registerPlugin(ScrollTrigger);

const isMobile = () =>
  typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches;

/* ── Accent color rotation for position badges ─────────────── */
const accentColors = [
  { bg: '#EDE9FE', fg: '#8B5CF6', border: '#8B5CF6' },
  { bg: '#FDF2FF', fg: '#F472B6', border: '#F472B6' },
  { bg: '#FFFBEB', fg: '#D97706', border: '#FBBF24' },
  { bg: '#ECFDF5', fg: '#059669', border: '#34D399' },
];

/* Faculty accent colors — distinct tones */
const facultyAccentColors = [
  { bg: '#FFF7ED', fg: '#C2410C', border: '#FB923C' }, // warm orange for Nodal Officer
  { bg: '#EFF6FF', fg: '#1D4ED8', border: '#60A5FA' }, // cool blue for Faculty Advisor
];

// Each card gets a different scatter origin for the converge effect
const scatterOrigins = [
  { x: -70, y: -40, rotate: -8  },  // TL
  { x:  40, y: -50, rotate:  6  },  // TR
  { x: -50, y:  30, rotate: -5  },  // BL
  { x:  60, y:  40, rotate:  8  },  // BR
  { x: -80, y: -20, rotate: -10 },  // far left
  { x:  80, y: -30, rotate:  7  },  // far right
  { x: -60, y:  50, rotate: -6  },
  { x:  50, y:  55, rotate:  9  },
  { x: -40, y: -55, rotate: -7  },
  { x:  70, y: -45, rotate:  5  },
];

const Team = () => {
  const facultyMembers = [
    { id: 'f1', name: 'Saji Justus',     position: 'Nodal Officer',    image: sajiImg,   linkedin: null },
    { id: 'f2', name: 'Ameera Beegom J', position: 'Faculty Advisor',  image: ameeraImg, linkedin: null },
  ];

  const teamMembers = [
    { id: 1,  name: 'Rahul V K',          position: 'Student Lead',             image: rahulvk,   linkedin: 'https://www.linkedin.com/in/rahul-v-k/' },
    { id: 2,  name: 'Ishma T P',          position: 'Student Lead',             image: ishma,     linkedin: 'https://www.linkedin.com/in/ishma-tp-229770373/' },
    { id: 3,  name: 'Pardhiv Suresh M',   position: 'Technical Lead',           image: pardhiv,   linkedin: 'https://www.linkedin.com/in/pardhiv-suresh-m/' },
    { id: 4,  name: 'Dany Stephen V P',   position: 'Quality & Ops Lead',       image: dany,      linkedin: 'https://www.linkedin.com/in/dany-stephen' },
    { id: 5,  name: 'Aman Xavier',        position: 'Finance Lead',             image: aman,      linkedin: 'https://www.linkedin.com/in/aman-xavier', objectPosition: 'center 20%' },
    { id: 6,  name: 'Mohamed Suhail D',   position: 'Creative & Innovation',    image: suhail,    linkedin: 'https://www.linkedin.com/in/mohamed-suhail-d' },
    { id: 7,  name: 'Niveditha A S',      position: 'Community Lead',           image: niveditha, linkedin: 'https://www.linkedin.com/in/niveditha-a-s-' },
    { id: 8,  name: 'Gaori Nandhana D S', position: 'Women Ent. Lead',          image: gaori,     linkedin: 'https://www.linkedin.com/in/gaori-nandana-d-s' },
    { id: 9,  name: 'Abhin M Raj',        position: 'IPR Research Lead',        image: abhin,     linkedin: 'https://www.linkedin.com/in/abhinmraj' },
    { id: 10, name: 'Akhil M S',          position: 'Branding & Marketing',     image: akhil,     linkedin: 'https://www.linkedin.com/in/akhil-ams/' },
  ];

  const cardRefs    = useRef<(HTMLDivElement | null)[]>([]);
  const facultyRefs = useRef<(HTMLDivElement | null)[]>([]);
  const headRef     = useRef<HTMLDivElement>(null);
  const gridRef     = useRef<HTMLDivElement>(null);
  const facultyGridRef = useRef<HTMLDivElement>(null);
  const facultyHeadRef = useRef<HTMLDivElement>(null);
  const leadsHeadRef   = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mobile = isMobile();

    // Main header
    if (headRef.current) {
      gsap.fromTo(headRef.current,
        { opacity: 0, y: 40 },
        { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out',
          scrollTrigger: { trigger: headRef.current, start: 'top 85%', toggleActions: 'play none none reverse' }
        }
      );
    }

    // Faculty sub-heading
    if (facultyHeadRef.current) {
      gsap.fromTo(facultyHeadRef.current,
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out',
          scrollTrigger: { trigger: facultyHeadRef.current, start: 'top 88%', toggleActions: 'play none none reverse' }
        }
      );
    }

    // Faculty cards entrance
    if (facultyRefs.current.length) {
      gsap.fromTo(facultyRefs.current,
        { x: (i) => (i === 0 ? -60 : 60), y: -30, rotate: (i) => (i === 0 ? -5 : 5), opacity: 0, scale: 0.85 },
        {
          x: 0, y: 0, rotate: 0, opacity: 1, scale: 1,
          duration: 0.8, stagger: 0.12, ease: 'elastic.out(1, 0.5)',
          scrollTrigger: { trigger: facultyGridRef.current, start: 'top 82%', toggleActions: 'play none none reverse' },
        }
      );
    }

    // Leads sub-heading
    if (leadsHeadRef.current) {
      gsap.fromTo(leadsHeadRef.current,
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out',
          scrollTrigger: { trigger: leadsHeadRef.current, start: 'top 88%', toggleActions: 'play none none reverse' }
        }
      );
    }

    // Lead cards — scatter to grid convergence
    if (cardRefs.current.length) {
      gsap.fromTo(cardRefs.current,
        {
          x: (i) => scatterOrigins[i % scatterOrigins.length].x * (mobile ? 0.35 : 1),
          y: (i) => scatterOrigins[i % scatterOrigins.length].y * (mobile ? 0.35 : 1),
          rotate: (i) => scatterOrigins[i % scatterOrigins.length].rotate * (mobile ? 0.35 : 1),
          opacity: 0,
          scale: 0.8,
        },
        {
          x: 0, y: 0, rotate: 0, opacity: 1, scale: 1,
          duration: 0.8, stagger: 0.05, ease: 'elastic.out(1, 0.5)',
          scrollTrigger: { trigger: gridRef.current, start: 'top 80%', toggleActions: 'play none none reverse' },
        }
      );
    }

    return () => {
      ScrollTrigger.getAll().forEach(t => t.kill());
    };
  }, []);

  /* ── Reusable member card ─────────────────────────────────── */
  const MemberCard = ({
    member,
    accent,
    refCallback,
    showLinkedin = true,
  }: {
    member: typeof teamMembers[0] & { linkedin: string | null };
    accent: typeof accentColors[0];
    refCallback?: (el: HTMLDivElement | null) => void;
    showLinkedin?: boolean;
  }) => (
    <motion.div
      ref={refCallback}
      whileHover={{ rotate: -1, scale: 1.04, boxShadow: '6px 6px 0 #F472B6' }}
      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
      className="group relative rounded-2xl border-2 border-[#1E293B] bg-white overflow-hidden cursor-default"
      style={{ boxShadow: '4px 4px 0 #1E293B', willChange: 'transform, opacity' }}
    >
      {/* Photo */}
      <div className="aspect-[3/4] overflow-hidden bg-gray-100">
        <img
          src={member.image}
          alt={member.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          style={{ objectPosition: (member as any).objectPosition || 'top' }}
          loading="lazy"
        />
      </div>

      {/* Info bar */}
      <div className="p-3">
        <h3
          className="text-sm font-bold leading-tight mb-1"
          style={{ fontFamily: "'Outfit', sans-serif", color: '#1E293B' }}
        >
          {member.name}
        </h3>
        <span
          className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border border-[#1E293B] leading-tight"
          style={{ background: accent.bg, color: accent.fg, fontFamily: "'Outfit', sans-serif" }}
        >
          {member.position}
        </span>
      </div>

      {/* LinkedIn hover overlay — only if linkedin is provided */}
      {showLinkedin && member.linkedin && (
        <div className="absolute inset-0 bg-[#1E293B]/80 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
          <a
            href={member.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="w-12 h-12 rounded-full flex items-center justify-center border-2 border-white hover-wiggle"
            style={{ background: '#8B5CF6' }}
            aria-label={`LinkedIn of ${member.name}`}
            onClick={(e) => e.stopPropagation()}
          >
            <Linkedin size={18} strokeWidth={2.5} className="text-white" />
          </a>
        </div>
      )}
    </motion.div>
  );

  /* ── Sub-section heading ──────────────────────────────────── */
  const SectionLabel = ({
    label,
    refProp,
    accentColor = '#8B5CF6',
  }: {
    label: string;
    refProp: React.RefObject<HTMLDivElement>;
    accentColor?: string;
  }) => (
    <div
      ref={refProp}
      className="flex items-center gap-4 mb-8 mt-14"
      style={{ opacity: 0 }}
    >
      <div className="flex-1 h-px" style={{ background: '#CBD5E1' }} />
      <span
        className="px-5 py-1.5 rounded-full text-sm font-extrabold tracking-widest uppercase border-2 border-[#1E293B]"
        style={{ background: accentColor, color: '#fff', fontFamily: "'Outfit', sans-serif", boxShadow: '3px 3px 0 #1E293B' }}
      >
        {label}
      </span>
      <div className="flex-1 h-px" style={{ background: '#CBD5E1' }} />
    </div>
  );

  return (
    <section id="team" className="py-24 relative overflow-hidden" style={{ background: '#F1F5F9' }}>

      {/* BG dot pattern */}
      <div className="absolute inset-0 dot-pattern opacity-50 pointer-events-none" />

      {/* BG decorative shapes */}
      <div
        className="absolute top-12 left-0 w-32 h-32 rounded-full opacity-30 pointer-events-none"
        style={{ background: '#FBBF24', transform: 'translateX(-40%)' }}
      />
      <div
        className="absolute bottom-12 right-0 w-48 h-48 rounded-full opacity-20 pointer-events-none"
        style={{ background: '#F472B6', transform: 'translateX(40%)' }}
      />

      <div className="relative z-10 max-w-6xl mx-auto px-6 lg:px-8">

        {/* ── Main Header ──────────────────────────────────── */}
        <div ref={headRef} className="flex flex-col items-center text-center mb-14" style={{ opacity: 0 }}>
          <div className="flex items-center gap-3 mb-6">
            <span
              className="px-4 py-1.5 text-xs font-bold tracking-widest uppercase rounded-full border-2 border-[#1E293B]"
              style={{ background: '#34D399', color: '#1E293B', fontFamily: "'Outfit', sans-serif" }}
            >
              Leadership
            </span>
          </div>
          <h2
            className="text-4xl md:text-5xl xl:text-6xl font-extrabold tracking-tight"
            style={{ fontFamily: "'Outfit', sans-serif", color: '#1E293B' }}
          >
            Meet the{' '}
            <span
              className="px-3 py-1 rounded-xl inline-block"
              style={{ background: '#8B5CF6', color: 'white' }}
            >
              Minds
            </span>{' '}
            Behind IEDC
          </h2>
        </div>

        {/* ── Faculty Sub-section ──────────────────────────── */}
        <SectionLabel label="Faculty" refProp={facultyHeadRef} accentColor="#C2410C" />

        <div
          ref={facultyGridRef}
          className="flex justify-center gap-6 flex-wrap"
          style={{ overflow: 'visible' }}
        >
          {facultyMembers.map((member, i) => (
            <div
              key={member.id}
              className="w-48 sm:w-52"
            >
              <MemberCard
                member={member as any}
                accent={facultyAccentColors[i % facultyAccentColors.length]}
                refCallback={(el) => { facultyRefs.current[i] = el; }}
                showLinkedin={false}
              />
            </div>
          ))}
        </div>

        {/* ── Leads Sub-section ────────────────────────────── */}
        <SectionLabel label="Leads" refProp={leadsHeadRef} accentColor="#8B5CF6" />

        <div
          ref={gridRef}
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5"
          style={{ overflow: 'visible' }}
        >
          {teamMembers.map((member, i) => {
            const accent = accentColors[i % accentColors.length];
            return (
              <MemberCard
                key={member.id}
                member={member as any}
                accent={accent}
                refCallback={(el) => { cardRefs.current[i] = el; }}
                showLinkedin={true}
              />
            );
          })}
        </div>

      </div>
    </section>
  );
};

export default Team;

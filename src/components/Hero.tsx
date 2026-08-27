import React, { useEffect, useRef } from "react";
import { ArrowRight, Rocket } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, useMotionValue, useSpring, useTransform, useScroll, MotionValue } from "framer-motion";
import FireMascot from "./FireMascot";
import heroVideo from '../assets/videos/hero-video.mp4';

gsap.registerPlugin(ScrollTrigger);

/* ── Floating decorative shapes with mouse & scroll parallax ── */
const FloatingShapes = ({ mouseX, mouseY }: { mouseX: MotionValue<number>; mouseY: MotionValue<number> }) => {
  const { scrollY } = useScroll();
  
  // Parallax configurations
  const springCfg = { damping: 25, stiffness: 120 };
  
  // Big Yellow Circle
  const x1 = useSpring(useTransform(mouseX, [-1, 1], [-50, 50]), springCfg);
  const my1 = useSpring(useTransform(mouseY, [-1, 1], [-50, 50]), springCfg);
  const sy1 = useTransform(scrollY, [0, 800], [0, -150]);
  const y1 = useTransform(() => my1.get() + sy1.get());

  // Pink Circle
  const x2 = useSpring(useTransform(mouseX, [-1, 1], [40, -40]), springCfg);
  const my2 = useSpring(useTransform(mouseY, [-1, 1], [40, -40]), springCfg);
  const sy2 = useTransform(scrollY, [0, 800], [0, -80]);
  const y2 = useTransform(() => my2.get() + sy2.get());

  // Purple Circle
  const x3 = useSpring(useTransform(mouseX, [-1, 1], [-30, 30]), springCfg);
  const my3 = useSpring(useTransform(mouseY, [-1, 1], [30, -30]), springCfg);
  const sy3 = useTransform(scrollY, [0, 800], [0, -120]);
  const y3 = useTransform(() => my3.get() + sy3.get());

  // Green Triangle
  const x4 = useSpring(useTransform(mouseX, [-1, 1], [60, -60]), springCfg);
  const my4 = useSpring(useTransform(mouseY, [-1, 1], [-60, 60]), springCfg);
  const sy4 = useTransform(scrollY, [0, 800], [0, -200]);
  const y4 = useTransform(() => my4.get() + sy4.get());

  // Small Yellow Square
  const x5 = useSpring(useTransform(mouseX, [-1, 1], [-20, 20]), springCfg);
  const my5 = useSpring(useTransform(mouseY, [-1, 1], [20, -20]), springCfg);
  const sy5 = useTransform(scrollY, [0, 800], [0, -60]);
  const y5 = useTransform(() => my5.get() + sy5.get());

  return (
    <>
      <motion.div
        className="absolute -top-8 -left-16 w-72 h-72 rounded-full opacity-60 pointer-events-none"
        style={{ background: "#FBBF24", zIndex: 0, x: x1, y: y1 }}
      >
        <motion.div className="w-full h-full" animate={{ scale: [1, 1.05, 1], rotate: [0, 5, 0] }} transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }} />
      </motion.div>

      <motion.div
        className="absolute top-24 right-8 w-20 h-20 rounded-full opacity-80 pointer-events-none"
        style={{ background: "#F472B6", border: "3px solid #1E293B", zIndex: 0, x: x2, y: y2 }}
      >
        <motion.div className="w-full h-full" animate={{ y: [0, -12, 0] }} transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut", delay: 0.8 }} />
      </motion.div>

      <motion.div
        className="absolute bottom-12 left-12 w-12 h-12 rounded-full opacity-70 pointer-events-none"
        style={{ background: "#8B5CF6", border: "3px solid #1E293B", zIndex: 0, x: x3, y: y3 }}
      >
        <motion.div className="w-full h-full" animate={{ y: [0, 10, 0], rotate: [0, -15, 0] }} transition={{ duration: 5.2, repeat: Infinity, ease: "easeInOut", delay: 1.2 }} />
      </motion.div>

      <motion.div
        className="absolute bottom-8 right-12 w-0 h-0 opacity-70 pointer-events-none"
        style={{
          borderLeft: "20px solid transparent",
          borderRight: "20px solid transparent",
          borderBottom: "36px solid #34D399",
          zIndex: 0,
          x: x4, y: y4
        }}
      >
        <motion.div className="w-full h-full" animate={{ rotate: [0, 12, 0] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 0.4 }} />
      </motion.div>

      <motion.div
        className="absolute top-1/2 left-8 w-10 h-10 rotate-12 opacity-60 pointer-events-none"
        style={{ background: "#FBBF24", border: "2px solid #1E293B", zIndex: 0, x: x5, y: y5 }}
      >
        <motion.div className="w-full h-full" animate={{ rotate: [12, 25, 12] }} transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 2 }} />
      </motion.div>
    </>
  );
};



const Hero = () => {
  const navigate = useNavigate();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);
  const btnsRef = useRef<HTMLDivElement>(null);
  const pillRowRef = useRef<HTMLDivElement>(null);

  // Mouse tracking for parallax
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const handleMouseMove = (e: React.MouseEvent) => {
    const { clientX, clientY } = e;
    const x = (clientX / window.innerWidth - 0.5) * 2;
    const y = (clientY / window.innerHeight - 0.5) * 2;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const stats = [
    { val: "✨", label: "Innovation", color: "#8B5CF6" },
    { val: "🚀", label: "Entrepreneurship", color: "#F472B6" },
    { val: "🤝", label: "Community", color: "#34D399" },
  ];

  // Entrance animation on mount
  useEffect(() => {
    const tl = gsap.timeline({ delay: 0.1 });

    if (headingRef.current)
      tl.fromTo(headingRef.current, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" });

    if (subRef.current)
      tl.fromTo(subRef.current, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" }, "-=0.4");

    if (btnsRef.current)
      tl.fromTo(btnsRef.current, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, "-=0.35");

    if (pillRowRef.current) {
      tl.fromTo(
        pillRowRef.current.children,
        { opacity: 0, y: 16, scale: 0.85 },
        {
          opacity: 1, y: 0, scale: 1,
          duration: 0.5,
          stagger: 0.1,
          ease: "elastic.out(1.2, 0.6)",
        },
        "-=0.2"
      );
    }

    return () => { tl.kill(); };
  }, []);

  return (
    <section
      id="home"
      className="relative min-h-screen flex items-center overflow-hidden pt-20"
      style={{ background: "#FFFDF5" }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* Background dot grid */}
      <div className="absolute inset-0 dot-pattern opacity-50 pointer-events-none" />

      {/* Floating decorative shapes */}
      <FloatingShapes mouseX={mouseX} mouseY={mouseY} />

      <div className="relative z-10 w-full max-w-6xl mx-auto px-6 lg:px-8 py-16 pointer-events-none">
        <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16 pointer-events-auto">

          {/* Left: Text Content */}
          <div className="flex-1 text-center lg:text-left">
            {/* Label pill */}
            <motion.div
              className="inline-flex items-center gap-2 mb-6 cursor-pointer"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              whileHover={{ scale: 1.05, rotate: -2 }}
              transition={{ duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
            >
              <span
                className="px-4 py-1.5 text-xs font-bold tracking-widest uppercase rounded-full border-2 border-[#1E293B] shadow-pop-sm transition-colors hover:bg-[#8B5CF6] hover:text-white"
                style={{ background: "#FBBF24", fontFamily: "'Outfit', sans-serif" }}
              >
                ✦ IEDC Venture Hub
              </span>
            </motion.div>

            {/* Main headline */}
            <h1
              ref={headingRef}
              className="text-5xl sm:text-6xl lg:text-7xl xl:text-8xl font-extrabold leading-[0.95] tracking-tight mb-6"
              style={{ fontFamily: "'Outfit', sans-serif", color: "#1E293B" }}
            >
              Build the{" "}
              <motion.span 
                className="relative inline-block cursor-default"
                whileHover={{ scale: 1.05, originX: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 10 }}
              >
                <span style={{ color: "#8B5CF6" }}>Future</span>
                {/* Squiggle underline */}
                <svg
                  className="absolute -bottom-3 left-0 w-full"
                  viewBox="0 0 220 12"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <motion.path
                    d="M2 9 C 30 3, 60 11, 90 5 C 120 -1, 150 10, 180 5 C 200 2, 210 8, 218 6"
                    stroke="#F472B6"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: 0.8, delay: 0.6, ease: "easeOut" }}
                  />
                </svg>
              </motion.span>
              <br />
              From Here.
            </h1>

            {/* Sub-text */}
            <p
              ref={subRef}
              className="text-lg sm:text-xl leading-relaxed mb-8 max-w-lg mx-auto lg:mx-0"
              style={{ color: "#64748B", fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              Where innovative ideas become successful startups.
              Hackathons, mentorship, and real-world startup fuel
              for the{" "}
              <span className="font-bold" style={{ color: "#1E293B" }}>
                next generation of founders.
              </span>
            </p>

            {/* CTA Buttons */}
            <div
              ref={btnsRef}
              className="flex flex-col sm:flex-row items-center gap-4 justify-center lg:justify-start"
            >
              <motion.button
                onClick={() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })}
                whileHover={{ y: -4, scale: 1.02, boxShadow: "8px 8px 0 #1E293B" }}
                whileTap={{ scale: 0.95 }}
                className="btn-candy text-base px-7 py-3.5"
              >
                Connect With Us
                <motion.span 
                  className="w-7 h-7 bg-white rounded-full flex items-center justify-center"
                  whileHover={{ x: 3 }}
                >
                  <ArrowRight size={14} style={{ color: "#8B5CF6" }} />
                </motion.span>
              </motion.button>

              <motion.button
                onClick={() => document.getElementById("events")?.scrollIntoView({ behavior: "smooth" })}
                whileHover={{ backgroundColor: "#FBBF24", y: -4, scale: 1.02, boxShadow: "8px 8px 0 #1E293B" }}
                whileTap={{ scale: 0.95 }}
                className="btn-outline text-base px-7 py-3.5"
              >
                Explore Events
              </motion.button>
            </div>

            {/* Social proof pill row */}
            <div
              ref={pillRowRef}
              className="flex flex-wrap items-center gap-3 mt-8 justify-center lg:justify-start"
            >
              {stats.map((item) => (
                <motion.div
                  key={item.label}
                  whileHover={{ y: -4, scale: 1.1, rotate: Math.random() > 0.5 ? 2 : -2 }}
                  transition={{ type: "spring", stiffness: 400, damping: 17 }}
                  className="flex items-center gap-2 px-4 py-2 rounded-full border-2 border-[#1E293B] bg-white shadow-pop-sm cursor-default"
                >
                  <span className="font-extrabold text-sm" style={{ color: item.color, fontFamily: "'Outfit', sans-serif" }}>
                    {item.val}
                  </span>
                  <span className="text-xs font-semibold" style={{ color: "#64748B" }}>
                    {item.label}
                  </span>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Right: Media Frame (Video + Mascot) */}
          <div className="w-full lg:w-[50%] flex flex-col md:flex-row items-center justify-center lg:justify-end gap-4 cursor-pointer z-10 relative mt-10 lg:mt-0">
            
            {/* The Video */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.8, x: 50, rotate: 2 }}
              animate={{ opacity: 1, scale: 1, x: 0, rotate: -2 }}
              whileHover={{ rotate: 0, scale: 1.02 }}
              transition={{ duration: 0.8, ease: "easeOut", delay: 0.4 }}
              className="relative w-[280px] sm:w-[320px] aspect-[9/16] rounded-3xl overflow-hidden border-4 border-[#1E293B] shadow-[8px_8px_0_#FBBF24] z-10 bg-[#1E293B] lg:translate-x-8"
            >
              <video 
                src={heroVideo} 
                autoPlay={true} 
                loop={true} 
                muted={true} 
                playsInline={true}
                onEnded={(e) => {
                  const target = e.target as HTMLVideoElement;
                  target.play();
                }}
                className="w-full h-full object-cover"
              />
            </motion.div>

            {/* The Mascot (Hidden as requested) */}
            {/* 
            <motion.div 
              initial={{ opacity: 0, x: -30, y: 30 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              transition={{ duration: 0.8, ease: "easeOut", delay: 0.6 }}
              className="w-48 md:w-60 -mt-16 md:mt-auto md:-ml-20 z-20"
            >
              <FireMascot />
            </motion.div>
            */}

          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;

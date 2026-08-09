import React, { useState, useEffect, useRef } from 'react';
import { Send, ArrowRight, MapPin, Clock, Mail } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const Contact = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '', email: '', subject: 'General Inquiry', message: ''
  });
  const [submitted, setSubmitted] = useState(false);

  const sectionRef   = useRef<HTMLElement>(null);
  const headRef      = useRef<HTMLDivElement>(null);
  const infoRefs     = useRef<(HTMLDivElement | null)[]>([]);
  const formRef      = useRef<HTMLDivElement>(null);
  const ctaRef       = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // Heading + subtext
    if (headRef.current) {
      gsap.fromTo(headRef.current,
        { opacity: 0, y: 35 },
        { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out',
          scrollTrigger: { trigger: headRef.current, start: 'top 85%', toggleActions: 'play none none reverse' }
        }
      );
    }

    // Info cards — staggered spring pop from below
    infoRefs.current.forEach((card, i) => {
      if (!card) return;
      gsap.fromTo(card,
        { opacity: 0, y: 40, scale: 0.9 },
        {
          opacity: 1, y: 0, scale: 1,
          duration: 0.6,
          delay: i * 0.1,
          ease: 'elastic.out(1, 0.6)',
          scrollTrigger: { trigger: card, start: 'top 88%', toggleActions: 'play none none reverse' },
        }
      );
    });

    // Form panel
    if (formRef.current) {
      gsap.fromTo(formRef.current,
        { opacity: 0, x: 50 },
        { opacity: 1, x: 0, duration: 0.7, ease: 'power3.out',
          scrollTrigger: { trigger: formRef.current, start: 'top 85%', toggleActions: 'play none none reverse' }
        }
      );
    }
    
    return () => {
      ScrollTrigger.getAll().forEach(t => t.kill());
    };
  }, []);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => {
      setFormData({ name: '', email: '', subject: 'General Inquiry', message: '' });
      setSubmitted(false);
    }, 3000);
  };

  const infoCards = [
    {
      icon: MapPin,
      label: "Visit Us",
      value: "College Of Engineering Muttathara, 695017",
      color: "#8B5CF6",
      bg: "#EDE9FE",
    },
    {
      icon: Clock,
      label: "Office Hours",
      value: "Mon–Fri: 9 AM–6 PM  ·  Sat: 10 AM–4 PM",
      color: "#D97706",
      bg: "#FFFBEB",
    },
    {
      icon: Mail,
      label: "Email Us",
      value: "support@iedc.edu.in",
      color: "#059669",
      bg: "#ECFDF5",
      href: "mailto:support@iedc.edu.in",
    },
  ];

  return (
    <section ref={sectionRef} id="contact" className="py-24 relative overflow-hidden" style={{ background: "#FFFDF5" }}>

      {/* BG confetti decorations */}
      <div
        className="absolute top-16 right-16 w-24 h-24 rounded-full opacity-40 pointer-events-none"
        style={{ background: "#FBBF24", border: "3px solid #1E293B" }}
      />
      <div
        className="absolute bottom-20 left-10 w-0 h-0 opacity-50 pointer-events-none"
        style={{ borderLeft: "20px solid transparent", borderRight: "20px solid transparent", borderBottom: "36px solid #F472B6" }}
      />
      <div
        className="absolute top-1/2 left-6 w-14 h-14 rotate-12 opacity-30 pointer-events-none"
        style={{ background: "#34D399", border: "2px solid #1E293B" }}
      />

      <div className="relative z-10 max-w-6xl mx-auto px-6 lg:px-8">

        {/* Section label + heading */}
        <div ref={headRef} style={{ opacity: 0 }}>
          <div className="flex items-center gap-3 mb-8">
            <span
              className="px-4 py-1.5 text-xs font-bold tracking-widest uppercase rounded-full border-2 border-[#1E293B]"
              style={{ background: "#F472B6", color: "#1E293B", fontFamily: "'Outfit', sans-serif" }}
            >
              Get In Touch
            </span>
          </div>

          <h2
            className="text-4xl md:text-5xl xl:text-6xl font-extrabold leading-[1.05] tracking-tight mb-4"
            style={{ fontFamily: "'Outfit', sans-serif", color: "#1E293B" }}
          >
            Let's Build{" "}
            <span style={{ color: "#8B5CF6" }}>Together.</span>
          </h2>
          <p
            className="text-lg leading-relaxed mb-14 max-w-xl"
            style={{ color: "#64748B", fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Ready to start your entrepreneurial journey? We're here every step of the way.
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-10">

          {/* Left: Info cards + CTA */}
          <div className="lg:w-2/5 flex flex-col gap-5">
            {infoCards.map((card, ci) => {
              const Icon = card.icon;
              return (
                <motion.div
                  key={card.label}
                  ref={(el) => { infoRefs.current[ci] = el; }}
                  whileHover={{ y: -4, scale: 1.02, boxShadow: '6px 6px 0 #8B5CF6' }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                  className="flex items-start gap-4 p-5 rounded-2xl border-2 border-[#1E293B] bg-white"
                  style={{ boxShadow: '4px 4px 0 #1E293B', opacity: 0, willChange: 'transform' }}
                >
                  <div
                    className="w-12 h-12 rounded-full flex-shrink-0 flex items-center justify-center border-2 border-[#1E293B]"
                    style={{ background: card.bg }}
                  >
                    <Icon size={20} strokeWidth={2.5} style={{ color: card.color }} />
                  </div>
                  <div>
                    <p className="text-xs font-bold tracking-widest uppercase mb-1" style={{ color: '#94a3b8' }}>
                      {card.label}
                    </p>
                    {card.href ? (
                      <a
                        href={card.href}
                        className="text-sm font-semibold hover:underline"
                        style={{ color: card.color, fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                      >
                        {card.value}
                      </a>
                    ) : (
                      <p className="text-sm font-semibold" style={{ color: '#1E293B', fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                        {card.value}
                      </p>
                    )}
                  </div>
                </motion.div>
              );
            })}

            {/* Join community CTA */}
            <motion.button
              ref={ctaRef}
              onClick={() => navigate('/register')}
              whileHover={{ y: -3, backgroundColor: '#FBBF24' }}
              whileTap={{ scale: 0.97 }}
              className="btn-outline w-full justify-center mt-2"
              style={{ minHeight: '52px' }}
            >
              Join Our Community
              <ArrowRight size={16} strokeWidth={2.5} />
            </motion.button>
          </div>

          {/* Right: Contact Form */}
          <div className="lg:w-3/5">
            <div
              ref={formRef}
              className="bg-white rounded-2xl border-2 border-[#1E293B] p-8 md:p-10"
              style={{ boxShadow: '8px 8px 0 #1E293B', opacity: 0 }}
            >
              <h3
                className="text-2xl font-bold mb-8"
                style={{ fontFamily: "'Outfit', sans-serif", color: "#1E293B" }}
              >
                Send a Message
              </h3>

              {submitted ? (
                <div
                  className="flex flex-col items-center justify-center py-16 gap-4 text-center"
                >
                  <div
                    className="w-16 h-16 rounded-full flex items-center justify-center text-2xl border-2 border-[#1E293B]"
                    style={{ background: "#34D399" }}
                  >
                    ✓
                  </div>
                  <h4 className="text-xl font-bold" style={{ fontFamily: "'Outfit', sans-serif", color: "#1E293B" }}>
                    Message Sent!
                  </h4>
                  <p style={{ color: "#64748B" }}>We'll get back to you soon.</p>
                </div>
              ) : (
                <form onSubmit={handleSendMessage} className="space-y-5">
                  <div className="grid md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-bold tracking-widest uppercase mb-2" style={{ color: "#64748B" }}>
                        Your Name
                      </label>
                      <input
                        type="text"
                        className="input-playful"
                        placeholder="Jane Doe"
                        value={formData.name}
                        onChange={e => setFormData(p => ({ ...p, name: e.target.value }))}
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold tracking-widest uppercase mb-2" style={{ color: "#64748B" }}>
                        Email Address
                      </label>
                      <input
                        type="email"
                        className="input-playful"
                        placeholder="jane@example.com"
                        value={formData.email}
                        onChange={e => setFormData(p => ({ ...p, email: e.target.value }))}
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold tracking-widest uppercase mb-2" style={{ color: "#64748B" }}>
                      Subject
                    </label>
                    <select
                      className="input-playful appearance-none"
                      value={formData.subject}
                      onChange={e => setFormData(p => ({ ...p, subject: e.target.value }))}
                    >
                      <option>General Inquiry</option>
                      <option>Startup Consultation</option>
                      <option>Event Registration</option>
                      <option>Partnership Opportunity</option>
                      <option>Mentorship Request</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold tracking-widest uppercase mb-2" style={{ color: "#64748B" }}>
                      Message
                    </label>
                    <textarea
                      rows={4}
                      className="input-playful resize-none"
                      placeholder="Tell us about your idea or question..."
                      value={formData.message}
                      onChange={e => setFormData(p => ({ ...p, message: e.target.value }))}
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn-candy w-full justify-center text-base py-4 mt-2"
                  >
                    Send Message
                    <span className="w-7 h-7 bg-white rounded-full flex items-center justify-center">
                      <Send size={14} style={{ color: "#8B5CF6" }} />
                    </span>
                  </button>
                </form>
              )}
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};

export default Contact;

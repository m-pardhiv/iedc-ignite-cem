import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';

const Footer = () => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = () => {
    if (email.trim()) {
      setSubscribed(true);
      setTimeout(() => { setEmail(''); setSubscribed(false); }, 3000);
    }
  };

  const quickLinks = [
    { title: "About IEDC", href: "#about" },
    { title: "Team",       href: "#team" },
    { title: "Programs",   href: "#programs" },
    { title: "Events",     href: "#events" },
    { title: "Contact",    href: "#contact" },
  ];

  const socialLinks = [
    { label: "Twitter",   href: "#", color: "#8B5CF6" },
    { label: "LinkedIn",  href: "#", color: "#F472B6" },
    { label: "Instagram", href: "#", color: "#FBBF24" },
  ];

  return (
    <footer className="relative overflow-hidden border-t-2 border-[#1E293B]" style={{ background: "#1E293B" }}>

      {/* ── Squiggle divider at very top ── */}
      <div className="w-full overflow-hidden leading-[0]" style={{ height: "60px", background: "#FFFDF5" }}>
        <svg
          viewBox="0 0 1440 60"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
          className="w-full h-full"
        >
          <path
            d="M0 30 C 120 10, 240 50, 360 30 C 480 10, 600 50, 720 30 C 840 10, 960 50, 1080 30 C 1200 10, 1320 50, 1440 30 L 1440 60 L 0 60 Z"
            fill="#1E293B"
          />
        </svg>
      </div>

      {/* BG dot pattern */}
      <div className="absolute inset-0 dot-pattern opacity-10 pointer-events-none" />

      {/* BG accent circles */}
      <div
        className="absolute bottom-0 left-0 w-64 h-64 rounded-full opacity-10 pointer-events-none"
        style={{ background: "#8B5CF6", transform: "translate(-40%, 40%)" }}
      />
      <div
        className="absolute top-0 right-0 w-48 h-48 rounded-full opacity-10 pointer-events-none"
        style={{ background: "#F472B6", transform: "translate(40%, -40%)" }}
      />

      <div className="relative z-10 max-w-6xl mx-auto px-6 lg:px-8 pt-16 pb-10">

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">

          {/* Brand */}
          <div className="lg:col-span-2">
            <h2
              className="text-4xl md:text-5xl font-extrabold mb-4 leading-none"
              style={{ fontFamily: "'Outfit', sans-serif", color: "#FFFDF5" }}
            >
              IEDC
              <br />
              <span style={{ color: "#FBBF24" }}>Venture Hub.</span>
            </h2>
            <p className="text-sm leading-relaxed mb-6 max-w-xs" style={{ color: "#94a3b8", fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              Empowering the next generation of entrepreneurs through innovation, mentorship, and startup support.
            </p>

            {/* Social links as pill buttons */}
            <div className="flex flex-wrap gap-3">
              {socialLinks.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  className="px-4 py-1.5 rounded-full border-2 border-white/20 text-xs font-bold hover:border-white transition-all"
                  style={{ color: "#FFFDF5", fontFamily: "'Outfit', sans-serif" }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = s.color)}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "")}
                >
                  {s.label}
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3
              className="text-xs font-bold tracking-widest uppercase mb-6"
              style={{ color: "#64748B", fontFamily: "'Outfit', sans-serif" }}
            >
              Navigate
            </h3>
            <ul className="space-y-3">
              {quickLinks.map((link) => (
                <li key={link.title}>
                  <a
                    href={link.href}
                    className="text-sm font-medium transition-colors hover:translate-x-1 inline-flex items-center gap-2"
                    style={{ color: "#94a3b8", fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                    onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = "#FBBF24")}
                    onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = "#94a3b8")}
                  >
                    {link.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <h3
              className="text-xs font-bold tracking-widest uppercase mb-6"
              style={{ color: "#64748B", fontFamily: "'Outfit', sans-serif" }}
            >
              Stay Updated
            </h3>
            <p className="text-sm mb-5" style={{ color: "#94a3b8" }}>
              Get the latest events and opportunities in your inbox.
            </p>

            {subscribed ? (
              <div
                className="px-4 py-3 rounded-xl border-2 border-[#34D399] text-sm font-bold text-center"
                style={{ background: "#064e3b20", color: "#34D399", fontFamily: "'Outfit', sans-serif" }}
              >
                ✓ Subscribed!
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="w-full px-4 py-3 rounded-xl border-2 border-white/20 bg-white/5 text-white placeholder-white/30 focus:outline-none focus:border-[#8B5CF6] text-sm transition-all"
                  onKeyDown={e => e.key === 'Enter' && handleSubscribe()}
                />
                <button
                  onClick={handleSubscribe}
                  className="btn-candy w-full justify-center text-sm py-3"
                >
                  Subscribe
                  <span className="w-6 h-6 bg-white rounded-full flex items-center justify-center">
                    <ArrowRight size={12} style={{ color: "#8B5CF6" }} />
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Bottom bar */}
        <div
          className="pt-8 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-4"
        >
          <p className="text-xs font-medium" style={{ color: "#64748B", fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            © 2026 IEDC CEM. All rights reserved. Empowering innovation since 2018.
          </p>
          <div className="flex gap-6 text-xs font-medium" style={{ color: "#64748B" }}>
            <a href="#" className="hover:text-white transition-colors">Privacy</a>
            <a href="#" className="hover:text-white transition-colors">Terms</a>
          </div>
        </div>

      </div>
    </footer>
  );
};

export default Footer;

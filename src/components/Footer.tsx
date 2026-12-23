import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const quickLinks = [
  { title: "About IEDC", href: "/#intro" },
  { title: "Team", href: "/#team" },
  { title: "Programs", href: "/#programs" },
  { title: "Events", href: "/#events" },
  { title: "Contact", href: "/#contact" },
];
const socialLinks = [
  { label: "Twitter", href: "#" },
  { label: "LinkedIn", href: "#" },
  { label: "Instagram", href: "#" },
];
const quiet = "text-[0.9375rem] text-white/75 transition-colors hover:text-white";

const Footer = () => {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = () => {
    if (email.trim()) {
      setSubscribed(true);
      setTimeout(() => { setEmail(""); setSubscribed(false); }, 3000);
    }
  };

  return (
    <footer className="bg-ink pb-8 pt-16 text-white">
      <div className="wrap">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_0.8fr_1.3fr] lg:gap-8">
          <div>
            <p className="display text-xl leading-tight">IEDC Venture Hub.</p>
            <p className="mt-3 max-w-[34ch] text-[0.9375rem] leading-relaxed text-white/75">
              Empowering the next generation of entrepreneurs through innovation, mentorship, and startup support.
            </p>
          </div>
          <div>
            <h3 className="text-[0.9375rem]">Navigate</h3>
            <ul className="mt-4 space-y-2.5">
              {quickLinks.map((l) => <li key={l.title}><Link to={l.href} className={quiet}>{l.title}</Link></li>)}
            </ul>
          </div>
          <ul className="space-y-2.5 lg:pt-[2.4rem]" aria-label="Social">
            {socialLinks.map((s) => <li key={s.label}><a href={s.href} className={quiet}>{s.label}</a></li>)}
          </ul>
          <div>
            <h3 className="text-[0.9375rem]">Stay Updated</h3>
            <p className="mt-4 text-[0.9375rem] leading-relaxed text-white/75">Get the latest events and opportunities in your inbox.</p>
            {subscribed ? (
              <p className="mt-4 flex min-h-[46px] items-center font-semibold text-gold" role="status">Subscribed!</p>
            ) : (
              <div className="mt-4 flex gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSubscribe()}
                  placeholder="your@email.com"
                  aria-label="Email address"
                  className="field min-w-0 !rounded-full !px-4"
                />
                <button onClick={handleSubscribe} className="btn btn-flame">Subscribe <ArrowRight size={15} /></button>
              </div>
            )}
          </div>
        </div>
        <div className="mt-14 flex flex-col justify-between gap-3 border-t border-white/15 pt-6 text-sm text-white/65 md:flex-row">
          <p>© 2026 IEDC CEM. All rights reserved. Empowering innovation since 2018.</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-white">Privacy</a>
            <a href="#" className="hover:text-white">Terms</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

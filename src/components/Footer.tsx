import { useRef, type PointerEvent } from "react";
import { ArrowUp, Instagram, Mail, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import logo from "@/assets/images/logo.webp";
import bed from "@/assets/rocks/bed.webp";
import bedHot from "@/assets/rocks/bed-hot.webp";
import StoneText from "@/components/lava/StoneText";
import { IEDC_EMAIL, IEDC_INSTAGRAM } from "@/lib/contact";
import { scrollToTarget } from "@/lib/scroll";
import "./footer.css";

const links = [
  ["About", "/#intro"], ["Programs", "/#programs"], ["Events", "/#events"],
  ["Gallery", "/#gallery"], ["Team", "/#team"], ["Contact", "/#contact"],
];

/** The end of every page, on a low bed of lava rocks that heat up under the pointer. */
const Footer = () => {
  const rocks = useRef<HTMLDivElement>(null);
  const warm = (e: PointerEvent) => {
    const el = rocks.current!, r = el.getBoundingClientRect();
    el.style.setProperty("--x", `${e.clientX - r.left}px`);
    el.style.setProperty("--y", `${e.clientY - r.top}px`);
  };
  return (
    <footer className="site-foot">
      <div className="wrap">
        <div className="grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-[1.55fr_0.85fr_1.1fr]">
          <div className="sm:col-span-2 lg:col-span-1">
            <p className="flex items-center gap-4">
              <span className="foot-logo"><img src={logo} alt="" className="h-9 w-auto object-contain" /></span>
              <span className="foot-name"><StoneText>IEDC Ignite CEM</StoneText></span>
            </p>
            <p className="mt-5 max-w-[38ch] text-[1.0625rem] leading-relaxed text-white/85">
              Empowering the next generation of entrepreneurs through innovation, mentorship, and startup support.
            </p>
          </div>
          <nav aria-label="Footer">
            <h3 className="text-lg">Explore</h3>
            <ul className="mt-3 grid max-w-[260px] grid-cols-2 gap-x-6">
              {links.map(([title, to]) => <li key={title}><Link to={to} className="foot-link">{title}</Link></li>)}
            </ul>
          </nav>
          <div>
            <h3 className="text-lg">Say hello</h3>
            <ul className="mt-3">
              <li><a href={`mailto:${IEDC_EMAIL}`} className="foot-link"><Mail size={18} aria-hidden="true" />{IEDC_EMAIL}</a></li>
              <li><a href={IEDC_INSTAGRAM} target="_blank" rel="noopener noreferrer" className="foot-link"><Instagram size={18} aria-hidden="true" />@iedc.ignite</a></li>
              <li className="foot-link"><MapPin size={18} aria-hidden="true" />College of Engineering Muttathara</li>
            </ul>
          </div>
        </div>
        <div className="mt-12 flex items-center justify-between gap-4 border-t border-white/15 pt-4 text-[0.9375rem] text-white/80">
          <p>© {new Date().getFullYear()} IEDC Ignite CEM</p>
          <button onClick={() => scrollToTarget(0)} className="foot-link">Back to top <ArrowUp size={16} aria-hidden="true" /></button>
        </div>
      </div>
      <div ref={rocks} className="foot-bed" onPointerMove={warm} onPointerDown={warm} aria-hidden="true">
        <img src={bed} alt="" loading="lazy" decoding="async" draggable={false} />
        <img src={bedHot} alt="" loading="lazy" decoding="async" draggable={false} className="bed-hot" />
      </div>
    </footer>
  );
};

export default Footer;

import type { MouseEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, CalendarDays, MapPin, Star } from "lucide-react";
import type { HomeBanner } from "@/lib/siteContent";

/** What the big screen says. The button's link covers the whole screen. */
const BannerWords = ({ banner: b, onPress }: { banner: HomeBanner; onPress?: (e: MouseEvent<HTMLAnchorElement>) => void }) => {
  const button = "btn mt-5 !min-h-[42px] shadow-[inset_0_0_0_1.5px_#FF7A2F] after:absolute after:inset-0 hover:bg-flame hover:text-ink";
  const size = b.title.length > 34 ? "text-[1.45rem]" : b.title.length > 18 ? "text-[1.8rem]" : "text-[2.4rem]";
  return (
    <>
      {b.label && <p className="inline-flex items-center gap-1.5 rounded-full bg-flame px-3 py-1.5 text-[0.8125rem] font-semibold leading-none text-ink"><Star size={13} fill="currentColor" aria-hidden="true" /> {b.label}</p>}
      <h3 className={`mt-4 ${size} leading-[1.04]`}>{b.title} {b.accent && <span className="block text-flame">{b.accent}</span>}</h3>
      {b.when && <p className="mt-4 flex items-start gap-2 text-[0.9375rem] leading-snug"><CalendarDays size={16} className="mt-0.5 shrink-0 text-flame" aria-hidden="true" /> {b.when}</p>}
      {b.where && <p className="mt-1.5 flex items-start gap-2 text-[0.9375rem] leading-snug"><MapPin size={16} className="mt-0.5 shrink-0 text-flame" aria-hidden="true" /> {b.where}</p>}
      {b.link.startsWith("/")
        ? <Link to={b.link} onClick={onPress} className={button}>{b.button} <ArrowRight size={16} aria-hidden="true" /></Link>
        : <a href={b.link} target="_blank" rel="noopener noreferrer" onClick={onPress} className={button}>{b.button} <ArrowUpRight size={16} aria-hidden="true" /></a>}
    </>
  );
};

export default BannerWords;

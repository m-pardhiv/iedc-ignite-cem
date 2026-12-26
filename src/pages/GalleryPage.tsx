import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import EmberField from "@/components/EmberField";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Reveal from "@/components/Reveal";
import PhotoStage from "@/components/gallery/PhotoStage";
import { usePageScroll } from "@/lib/scroll";
import { useSite } from "@/lib/siteContent";

const GalleryPage = () => {
  usePageScroll();
  const { albums, highlights } = useSite();
  const shows = [{ title: "Highlights", to: "", photos: highlights }, ...albums];
  const [picked, setShow] = useState(0), show = Math.min(picked, shows.length - 1);

  return (
    <div className="min-h-screen bg-ink text-white">
      <Header />
      <main>
        <section className="stage-bg overflow-hidden pb-20 pt-28 [--gy:58%] md:pt-32">
          <EmberField />
          <div className="wrap mb-9 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
            <h1 className="text-[clamp(2.25rem,4.6vw,3.25rem)] leading-none">Gallery</h1>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Choose an event">
              {shows.map((s, i) => (
                <button
                  key={s.to}
                  onClick={() => setShow(i)}
                  aria-pressed={i === show}
                  className={`relative min-h-[42px] rounded-full px-4 text-left text-sm font-semibold transition-colors ${i === show ? "text-ink" : "bg-white/[0.08] hover:bg-white/[0.16]"}`}
                >
                  {i === show && <motion.span layoutId="gallery-show" className="absolute inset-0 rounded-full bg-flame" transition={{ type: "spring", stiffness: 350, damping: 32 }} />}
                  <span className="relative">{s.title}</span>
                </button>
              ))}
            </div>
          </div>
          <PhotoStage key={show} photos={shows[show].photos} className="h-[380px] sm:h-[min(56svh,540px)]" />
        </section>

        <section className="section bg-mist text-ink">
          <div className="wrap">
            <h2 className="title">Browse by event</h2>
            <ul className="mt-14 grid gap-x-10 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
              {albums.map((a, i) => (
                <li key={a.to}>
                  <Reveal delay={(i % 3) * 0.08}>
                    <Link to={a.to} className="group block rounded-[14px]">
                      <div className="relative mx-auto aspect-[4/3.6] w-[88%]">
                        {a.photos.slice(0, 3).reverse().map((p, k, all) => {
                          const depth = all.length - 1 - k; // 0 = top print
                          const pose = ["group-hover:-translate-y-2", "rotate-[5deg] group-hover:translate-x-6 group-hover:rotate-[10deg]", "-rotate-[5deg] group-hover:-translate-x-6 group-hover:-rotate-[10deg]"][depth];
                          return <img key={p.id} src={p.src} alt="" loading="lazy" className={`absolute inset-0 h-full w-full rounded-[12px] object-cover object-[50%_30%] shadow-[0_14px_28px_-14px_rgb(6_33_42/0.6)] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${pose}`} />;
                        })}
                      </div>
                      <h3 className="mt-7 text-lg leading-snug">{a.title}</h3>
                      <p className="mt-1 flex items-center gap-2 text-[0.9375rem] text-steel">{a.when} <ArrowRight size={15} className="transition-transform duration-300 group-hover:translate-x-1.5" /></p>
                    </Link>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default GalleryPage;

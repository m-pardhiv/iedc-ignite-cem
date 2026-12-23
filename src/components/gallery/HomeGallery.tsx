import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import EmberField from "@/components/EmberField";
import Reveal from "@/components/Reveal";
import { highlights } from "@/lib/eventStyle";
import PhotoStage from "./PhotoStage";

/** A handful of the best photos, on the stage. The rest live in the gallery. */
const HomeGallery = ({ title, text, id }: { title: string; text?: string; id?: string }) => (
  <section id={id} className="stage-bg section overflow-hidden [--gy:52%]">
    <EmberField count={18} />
    <Reveal className="wrap mb-10 flex flex-wrap items-end justify-between gap-6">
      <div>
        <h2 className="title">{title}</h2>
        {text && <p className="mt-3 max-w-xl text-white/80">{text}</p>}
      </div>
      <Link to="/gallery" className="btn btn-line">Open the gallery <ArrowRight size={16} /></Link>
    </Reveal>
    <PhotoStage photos={highlights} />
  </section>
);

export default HomeGallery;

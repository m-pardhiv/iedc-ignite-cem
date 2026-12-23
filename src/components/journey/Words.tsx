import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { needs, type Program } from "./programs";

export const Opening = () => (
  <>
    <p className="font-semibold text-white/75">IEDC Ignite CEM</p>
    <h2 className="display mt-2 text-[clamp(1.9rem,4.2vw,3.25rem)] leading-[1.06] lg:mt-3">Build the Future<br />From Here.</h2>
    <p className="mt-3 max-w-[46ch] text-[0.9375rem] leading-relaxed text-white/85 lg:mt-5 lg:text-[1.0625rem]">
      Where innovative ideas become successful startups. Hackathons, mentorship, and real-world startup fuel for the{" "}
      <strong className="font-semibold text-white">next generation of founders.</strong>
    </p>
    <div className="mt-5 flex flex-wrap gap-2.5 lg:mt-7">
      <Link to="/#contact" className="btn btn-flame">Connect With Us <ArrowRight size={16} /></Link>
      <Link to="/#events" className="btn btn-line">Explore Events</Link>
    </div>
  </>
);

export const ProgramsIntro = () => (
  <>
    <p className="font-semibold text-white/75">Initiatives</p>
    <h2 className="title mt-1 lg:mt-2">Core Programs</h2>
    <p className="mt-2.5 max-w-[46ch] text-[0.9375rem] leading-relaxed text-white/85 lg:mt-4 lg:text-base">
      Proven methodologies backed by years of experience in nurturing
      successful entrepreneurs. Apply to find the right fit for your venture.
    </p>
  </>
);

export const Needs = ({ need, onPick }: { need: string | null; onPick: (program: number, need: string) => void }) => (
  <>
    <h3 className="text-[0.9375rem] lg:text-lg">What do you need most right now?</h3>
    {/* On a phone the choices slide sideways in two rows, which leaves room for the islands. */}
    <div className="-mx-6 mt-2.5 grid auto-cols-max grid-flow-col grid-rows-2 gap-1.5 overflow-x-auto px-6 pb-1 [scrollbar-width:none] lg:mx-0 lg:mt-4 lg:flex lg:flex-wrap lg:gap-2 lg:overflow-visible lg:p-0">
      {needs.map((n) => (
        <button
          key={n.text}
          onClick={() => onPick(n.program, n.text)}
          aria-pressed={need === n.text}
          className={`min-h-[40px] rounded-full px-3.5 text-[0.8125rem] font-semibold transition-colors lg:min-h-[42px] lg:px-4 lg:text-sm ${need === n.text ? "bg-gold text-ink" : "bg-white/[0.1] text-white hover:bg-white/[0.18]"}`}
        >
          {n.text}
        </button>
      ))}
    </div>
  </>
);

export const ProgramWords = ({ program, need }: { program: Program; need: string | null }) => (
  <>
    <h3 className="flex items-center gap-3 text-xl leading-tight lg:text-[1.75rem]"><program.icon size={24} className="shrink-0 text-flame" aria-hidden="true" /> {program.title}</h3>
    <p className="mt-1.5 font-semibold text-gold">{program.duration}</p>
    <p className="mt-2 max-w-[48ch] text-[0.9375rem] leading-relaxed text-white/85 lg:mt-3 lg:text-base">{program.description}</p>
    <h4 className="mt-3 text-sm font-semibold text-white/75 [font-stretch:100%] [letter-spacing:0] lg:mt-5">Key Features</h4>
    <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 lg:mt-2.5 lg:gap-x-6 lg:gap-y-2">
      {program.features.map((f) => (
        <li key={f} className={`flex items-center gap-2 text-sm transition-colors lg:gap-2.5 lg:text-[0.9375rem] ${f === need ? "font-semibold text-gold" : ""}`}><Check size={16} className="shrink-0 text-gold" aria-hidden="true" /> {f}</li>
      ))}
    </ul>
  </>
);

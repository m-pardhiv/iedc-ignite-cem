import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { programs } from "./programs";
import "./program-trail.css";

const DOWN = "M5 0 L7 18 L3 39 L6.5 60 L3.5 82 L5 100", OVER = "M0 0 L9 7 L15 9 L27 20 L33 22 L48 34";

const Crack = ({ d, box, className }: { d: string; box: string; className: string }) => (
  <svg viewBox={box} preserveAspectRatio="none" className={`trail-crack ${className}`} aria-hidden="true"><path d={d} /><path d={d} /></svg>
);

/** The four programs as rings along a crack of lava, one open at a time. The ones that belong to the lit object light up with it, and opening one wakes its object. */
const ProgramList = ({ lit, onWake }: { lit: number; onWake: (pillar: number) => void }) => {
  const [open, setOpen] = useState(-1);
  const press = (i: number) => {
    setOpen(open === i ? -1 : i);
    if (open !== i) onWake(programs[i].pillar);
  };
  return (
    <ul className="trail">
      {programs.map((p, i) => (
        <li key={p.title} className={lit === p.pillar ? "is-lit" : ""}>
          {i > 0 && <Crack d={OVER} box="0 0 48 34" className="trail-over" />}
          {i < programs.length - 1 && <Crack d={DOWN} box="0 0 10 100" className="trail-down" />}
          <h4>
            <button onClick={() => press(i)} aria-expanded={open === i} aria-controls={`program-${i}`} className="trail-row group">
              <span className="trail-ring" data-ring><p.icon size={20} aria-hidden="true" /></span>
              <span className="min-w-0">
                <span className="flex items-center gap-2 text-base leading-tight transition-colors group-hover:text-gold lg:text-[1.125rem]">
                  {p.title}
                  <ChevronDown size={16} className={`shrink-0 text-white/60 transition-transform duration-300 motion-reduce:transition-none ${open === i ? "rotate-180" : ""}`} aria-hidden="true" />
                </span>
                <span className="mt-1 block text-sm font-medium leading-none text-white/75 [letter-spacing:0]">{p.duration}</span>
              </span>
            </button>
          </h4>
          <div id={`program-${i}`} className={`grid transition-[grid-template-rows,visibility] duration-300 ease-out motion-reduce:transition-none ${open === i ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]"}`}>
            <div className="overflow-hidden">
              <div className="trail-more">
                <p className="max-w-[52ch] text-[0.9375rem] leading-relaxed text-white/85">{p.description}</p>
                <ul className="mt-2.5 grid max-w-[420px] grid-cols-2 gap-x-4 gap-y-1.5">
                  {p.features.map((f) => <li key={f} className="flex items-center gap-2 text-sm"><Check size={14} className="shrink-0 text-gold" aria-hidden="true" /> {f}</li>)}
                </ul>
              </div>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
};

export default ProgramList;

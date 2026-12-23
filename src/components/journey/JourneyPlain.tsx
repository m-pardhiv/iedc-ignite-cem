import { useState } from "react";
import EmberField from "@/components/EmberField";
import Reveal from "@/components/Reveal";
import { programs } from "./programs";
import { Needs, Opening, ProgramsIntro, ProgramWords } from "./Words";

/** The same journey without the flight: for reduced motion, and for machines that can't draw it. */
const JourneyPlain = () => {
  const [need, setNeed] = useState<string | null>(null);
  const pick = (i: number, text: string) => {
    setNeed(text);
    document.getElementById(`program-${i}`)?.scrollIntoView({ block: "center" });
  };
  return (
    <section id="intro" className="stage-bg section overflow-hidden [--gx:70%] [--gy:30%]">
      <EmberField />
      <div className="wrap">
        <Reveal className="max-w-[640px]"><Opening /></Reveal>
        <div id="programs" className="mt-20 grid gap-8 lg:grid-cols-2">
          <Reveal><ProgramsIntro /></Reveal>
          <Reveal><Needs need={need} onPick={pick} /></Reveal>
        </div>
        <ul className="mt-10 grid gap-4 md:grid-cols-2">
          {programs.map((p, i) => <li key={p.title} id={`program-${i}`} className="rounded-[14px] bg-petrol p-6 lg:p-8"><ProgramWords program={p} need={need} /></li>)}
        </ul>
      </div>
    </section>
  );
};

export default JourneyPlain;

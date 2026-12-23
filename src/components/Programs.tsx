import { lazy, Suspense, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Check, Code, Handshake, Rocket } from "lucide-react";
import EmberField from "@/components/EmberField";
import Reveal from "@/components/Reveal";
import { canRender3D } from "@/lib/webgl";
import { useOnScreen } from "@/lib/useOnScreen";

const ProgramsScene = lazy(() => import("@/components/three/ProgramsScene"));

const programs = [
  {
    title: "Startup Incubation",
    duration: "6–12 months",
    description: "Comprehensive support for early-stage startups including mentorship, workspace, and funding opportunities.",
    features: ["Dedicated workspace", "1:1 mentorship", "Funding connections", "Legal support"],
    icon: Rocket,
  },
  {
    title: "Entrepreneur Bootcamp",
    duration: "3 months",
    description: "Intensive program covering all aspects of entrepreneurship from ideation to business model validation.",
    features: ["Weekly workshops", "Industry experts", "Peer networking", "Demo day"],
    icon: BookOpen,
  },
  {
    title: "Mentorship Program",
    duration: "Ongoing",
    description: "Connect with successful entrepreneurs and industry leaders for personalized guidance and support.",
    features: ["Expert mentors", "Monthly sessions", "Industry insights", "Network access"],
    icon: Handshake,
  },
  {
    title: "Tech Innovation Lab",
    duration: "4 months",
    description: "Focus on technology-driven solutions with access to cutting-edge tools and resources.",
    features: ["Latest tech stack", "Research support", "Patent guidance", "Tech partnerships"],
    icon: Code,
  },
];

/** Two things from each program, mixed up, so you can start from what you need. */
const needs = [0, 1].flatMap((pick) => programs.map((p, i) => ({ text: p.features[pick * 2], program: i })));

/** A turntable with one object per program. Turn it, tap an object, or pick what you need. */
const Programs = () => {
  const stage = useRef<HTMLDivElement>(null);
  const near = useOnScreen(stage, "100px");
  const [has3D] = useState(canRender3D);
  const [current, setCurrent] = useState(0);
  const [need, setNeed] = useState<string | null>(null);
  const program = programs[current];
  const choose = (i: number, from: string | null = null) => {
    setCurrent(i);
    setNeed(from);
  };

  return (
    <section id="programs" className="stage-bg section overflow-hidden [--gx:28%] [--gy:58%]">
      <EmberField />
      <div className="wrap">
        <Reveal className="grid items-end gap-5 lg:grid-cols-[1.15fr_1fr] lg:gap-10">
          <div>
            <p className="font-semibold text-white/75">Initiatives</p>
            <h2 className="title mt-2">Core Programs</h2>
          </div>
          <p className="max-w-[56ch] leading-relaxed text-white/80">
            Proven methodologies backed by years of experience in nurturing
            successful entrepreneurs. Apply to find the right fit for your venture.
          </p>
        </Reveal>

        <div className="mt-8 grid items-center gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-10">
          <div ref={stage} className="h-[300px] sm:h-[400px] lg:-ml-10">
            {has3D
              ? <Suspense><ProgramsScene active={near} current={current} onPick={(i) => choose(i)} /></Suspense>
              : <div className="grid h-full place-items-center"><program.icon size={180} strokeWidth={0.8} className="text-gold" aria-hidden="true" /></div>}
          </div>

          <div>
            <div className="grid grid-cols-2 gap-1.5" role="tablist" aria-label="Programs">
              {programs.map((p, i) => (
                <button
                  key={p.title}
                  role="tab"
                  id={`program-tab-${i}`}
                  aria-selected={i === current}
                  aria-controls="program-panel"
                  onClick={() => choose(i)}
                  className={`relative flex min-h-[48px] items-center gap-2.5 rounded-[10px] px-3.5 text-left text-sm font-semibold leading-tight transition-colors ${i === current ? "text-ink" : "bg-white/[0.06] text-white/85 hover:bg-white/[0.12]"}`}
                >
                  {i === current && <motion.span layoutId="program-tab" className="absolute inset-0 rounded-[10px] bg-flame" transition={{ type: "spring", stiffness: 380, damping: 34 }} />}
                  <p.icon size={17} className="relative shrink-0" aria-hidden="true" /><span className="relative">{p.title}</span>
                </button>
              ))}
            </div>
            <div id="program-panel" role="tabpanel" aria-labelledby={`program-tab-${current}`} className="mt-6 min-h-[272px] sm:min-h-[228px]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={current} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }}>
                  <h3 className="text-2xl">{program.title}</h3>
                  <p className="mt-1.5 font-semibold text-gold">{program.duration}</p>
                  <p className="mt-3 max-w-[48ch] leading-relaxed text-white/85">{program.description}</p>
                  <h4 className="mt-5 text-sm font-semibold text-white/75 [font-stretch:100%] [letter-spacing:0]">Key Features</h4>
                  <ul className="mt-2.5 grid grid-cols-2 gap-x-6 gap-y-2">
                    {program.features.map((f) => (
                      <li key={f} className={`flex items-center gap-2.5 text-[0.9375rem] transition-colors ${f === need ? "font-semibold text-gold" : ""}`}><Check size={16} className="shrink-0 text-gold" aria-hidden="true" /> {f}</li>
                    ))}
                  </ul>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-white/15 pt-7">
          <h3 className="text-lg">What do you need most right now?</h3>
          <div className="mt-4 flex flex-wrap gap-2">
            {needs.map((n) => (
              <button
                key={n.text}
                onClick={() => choose(n.program, n.text)}
                aria-pressed={need === n.text}
                className={`min-h-[42px] rounded-full px-4 text-sm font-semibold transition-colors ${need === n.text ? "bg-gold text-ink" : "bg-white/[0.08] text-white hover:bg-white/[0.16]"}`}
              >
                {n.text}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Programs;

import StoneText from "@/components/lava/StoneText";
import EmberField from "@/components/EmberField";
import LavaRocks, { type RockSpot } from "@/components/LavaRocks";
import Reveal from "@/components/Reveal";
import LandingPad from "@/components/flight/LandingPad";
import { useFlight } from "@/lib/flight";
import { getLenis } from "@/lib/lenis";
import { faculty, leads } from "./team/members";
import Portrait from "./team/Portrait";
import "./team/team.css";

/** Only a few, so the faces come first. */
const rocks: RockSpot[] = [
  { look: "a", side: "left", y: 0.13, x: 0.2, size: 0.7 },
  { look: "c", side: "right", y: 0.4, x: 0.2, size: 0.7 },
  { look: "isle", side: "left", y: 0.7, x: 0.3, size: 0.7 },
];

/** The heading and faculty share the leads' five columns on a wide screen. */
const Team = () => {
  const fly = useFlight();
  return (
    <section id="team" className="stage-bg section overflow-hidden [--gx:70%] [--gy:36%]">
      <EmberField />
      <LavaRocks spots={rocks} />
      <div className="wrap relative">
        <div className="grid gap-y-10 lg:grid-cols-5 lg:gap-x-4">
          <div className="relative flex flex-col lg:col-span-3">
            <Reveal>
              <h2 className="title title-lava"><StoneText>{"Meet the *Minds*\nBehind IEDC"}</StoneText></h2>
            </Reveal>
            {/* The rocket's landing spot. Press it to ride back up. */}
            {fly && (
              <button
                onClick={() => { const top = document.getElementById("intro"); if (top) getLenis()?.scrollTo(top, { duration: 4 }); }}
                className="absolute -bottom-9 -right-1 rounded-3xl lg:static lg:ml-[48%] lg:mt-auto lg:w-max"
                aria-label="Fly the rocket back up to the start"
              >
                <LandingPad stop="team" className="[--u:0.4px] lg:[--u:1px]" />
              </button>
            )}
          </div>
          <Reveal delay={0.08} className="lg:col-span-2">
            <h3 className="mb-4 text-lg">Faculty</h3>
            <ul className="crew sm:max-w-[460px] lg:max-w-none">
              {faculty.map((m) => <li key={m.id}><Portrait member={m} /></li>)}
            </ul>
          </Reveal>
        </div>

        <h3 className="mb-4 mt-12 text-lg">Leads</h3>
        <ul className="crew crew-leads">
          {leads.map((m, i) => <li key={m.id}><Reveal delay={(i % 5) * 0.05} className="h-full"><Portrait member={m} /></Reveal></li>)}
        </ul>
      </div>
    </section>
  );
};

export default Team;

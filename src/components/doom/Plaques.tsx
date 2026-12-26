import { useRef } from "react";
import { festEvents, formatDay, type FestEvent } from "@/lib/festData";
import Emblem from "@/components/fest/Emblem";

const Plaque = ({ event, index, onOpen }: { event: FestEvent; index: number; onOpen: () => void }) => {
  const ref = useRef<HTMLButtonElement>(null);
  const push = () => {
    const el = ref.current!;
    el.classList.remove("is-pushed");
    void el.offsetWidth; // starts the swing over if it is still going
    el.classList.add("is-pushed");
  };
  return (
    <div className="plaque-hang" style={{ animationDelay: `${-index * 1.7}s` }}>
      <div className="mx-auto flex w-[62%] justify-between" aria-hidden="true">
        {[0, 1].map((i) => <span key={i} className="links" style={{ height: [92, 58, 112, 66, 84][index] }} />)}
      </div>
      <button ref={ref} type="button" onClick={() => { push(); onOpen(); }} onPointerEnter={(e) => e.pointerType === "mouse" && push()} onAnimationEnd={() => ref.current?.classList.remove("is-pushed")} className="plaque plate -mt-1 px-3 pb-5 pt-6 text-center">
        <span className="plaque-emblem relative mx-auto block h-[clamp(64px,7vw,96px)] w-[clamp(64px,7vw,96px)]">
          <Emblem name={event.emblem} colors={["#7f8d89", "#4b5855", "#10181a"]} className="cold absolute inset-0 h-full w-full" />
          <Emblem name={event.emblem} colors={["#ff7a2f", "#ffc46a", "#2a0d05"]} className="hot absolute inset-0 h-full w-full" />
        </span>
        <span className="display mt-4 block text-[1.0625rem] leading-tight">{event.title}</span>
        <span className="mt-1 block text-sm text-white/80">{event.days.length > 1 ? "Both days" : formatDay(event.days[0])}</span>
      </button>
    </div>
  );
};

/** The five events, forged in iron and hung up to swing. They heat up under the pointer. */
const Plaques = ({ onOpen }: { onOpen: (slug: string) => void }) => (
  <ul className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-8 lg:flex-nowrap lg:gap-x-7">
    {festEvents.map((e, i) => <li key={e.slug} className="w-[42%] max-w-[190px] sm:w-[28%] lg:w-auto lg:max-w-none lg:flex-1"><Plaque event={e} index={i} onOpen={() => onOpen(e.slug)} /></li>)}
  </ul>
);

export default Plaques;

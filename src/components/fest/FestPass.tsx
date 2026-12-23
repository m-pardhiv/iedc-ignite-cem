import type { PointerEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import ignoWave from "@/assets/igno/wave.webp";
import { fest, festDates, festMonthYear, type FestEvent } from "@/lib/festData";
import Emblem from "./Emblem";

interface Props {
  name: string;
  detail: string;
  events: { event: FestEvent; waitlist?: boolean }[];
  /** Set once registered. The pass lights up. */
  passId?: string;
}

const tilt = (e: PointerEvent<HTMLDivElement>) => {
  if (e.pointerType !== "mouse") return;
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 14}deg`);
  e.currentTarget.style.setProperty("--rx", `${((e.clientY - r.top) / r.height - 0.5) * -10}deg`);
};
const level = (e: PointerEvent<HTMLDivElement>) => {
  e.currentTarget.style.removeProperty("--rx");
  e.currentTarget.style.removeProperty("--ry");
};

/** The pass itself. It fills in while you type. */
const FestPass = ({ name, detail, events, passId }: Props) => (
  <div className="[perspective:1100px]" onPointerMove={tilt} onPointerLeave={level}>
    <div className={`overflow-hidden rounded-[14px] shadow-[0_30px_50px_-28px_rgb(0_0_0/0.8)] transition-[transform,background-color,color] duration-500 ease-out [transform:rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))] ${passId ? "bg-flame text-ink" : "bg-petrol text-white"}`}>
      <div className="relative flex min-h-[148px] items-start justify-between gap-3 p-6 pb-0">
        <div>
          <p className="display text-2xl leading-none">{fest.name.split(" ")[0]}</p>
          <p className="mt-1.5 text-sm font-semibold">{fest.name.split(" ").slice(1).join(" ")}</p>
          <p className="mt-4 text-sm font-medium">{festDates} {festMonthYear.split(" ")[1]}</p>
        </div>
        <img src={ignoWave} alt="" className="-mb-3 -mr-1 h-[142px] w-auto shrink-0 object-contain" />
      </div>
      <div className="striker h-4" aria-hidden="true" />
      <div className="p-6">
        <p className="display min-h-[1.6em] break-words text-xl leading-tight">{name || "Your name"}</p>
        <p className="mt-1 min-h-[1.4em] break-words text-sm">{detail || "Register number, year and branch"}</p>
        <ul className="mt-5 min-h-[44px] space-y-2">
          <AnimatePresence initial={false}>
            {events.map(({ event, waitlist }) => (
              <motion.li key={event.slug} layout initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 14 }} transition={{ duration: 0.3 }} className="flex items-center gap-2.5 text-[0.9375rem] font-semibold">
                <Emblem name={event.emblem} colors={passId ? ["#06212A", "#F7F9F8", "#FF7A2F"] : ["#FF7A2F", "#FFB347", "#0F3D4A"]} className="h-5 w-5 shrink-0" />
                {event.title}{waitlist && <span className="text-sm font-medium">(waitlist)</span>}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        {passId && <p className="display mt-5 border-t border-ink/25 pt-4 text-2xl tabular-nums">{passId}</p>}
      </div>
    </div>
  </div>
);

export default FestPass;

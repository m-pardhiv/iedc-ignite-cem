import type { PointerEvent, ReactNode } from "react";
import { formatDay, type EmblemName, type FestEvent } from "@/lib/festData";
import ignoIdle from "@/assets/igno/idle.webp";
import Emblem from "./Emblem";
import { labelFor } from "./labels";
import { Match } from "./Match";

/** Leans towards the pointer. */
const tilt = (e: PointerEvent<HTMLElement>) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--rx", `${((e.clientX - r.left) / r.width - 0.5) * 26}`);
  e.currentTarget.style.setProperty("--ry", `${((e.clientY - r.top) / r.height - 0.5) * 14}`);
};
const level = (e: PointerEvent<HTMLElement>) => {
  e.currentTarget.style.removeProperty("--rx");
  e.currentTarget.style.removeProperty("--ry");
};

/** A real box in CSS 3D: printed front, striking side, and a tray that slides out of the top. */
const Box = ({ index, emblem, igno, children }: { index: number; emblem: EmblemName; igno?: boolean; children: ReactNode }) => {
  const l = labelFor(index);
  return (
    <span className="box3d-body block">
      <span className="box3d-back" style={{ background: l.ground }} />
      <span className="box3d-drawer block overflow-visible">
        <span className="absolute inset-x-[7%] top-[5%] flex justify-between">
          {Array.from({ length: 8 }, (_, i) => <Match key={i} className={`w-[7%] ${igno && i > 1 && i < 6 ? "invisible" : ""}`} />)}
        </span>
        {igno && <img src={ignoIdle} alt="" className="absolute left-1/2 top-[-6%] h-[112%] w-auto max-w-none -translate-x-1/2" />}
      </span>
      <span className="box3d-top" />
      <span className="box3d-side striker" />
      <span className="box3d-front flex flex-col text-left" style={{ background: l.ground, color: l.text }}>
        <span className="grid min-h-0 flex-1 place-items-center p-[9%] pb-0">
          <Emblem name={emblem} colors={[l.shape, l.detail, l.ground]} className="h-full max-h-[104px] w-auto" />
        </span>
        <span className="block p-[8%]">{children}</span>
      </span>
    </span>
  );
};

export const EventMatchbox = ({ event, index, onOpen }: { event: FestEvent; index: number; onOpen: () => void }) => (
  <button type="button" onClick={onOpen} onPointerMove={tilt} onPointerLeave={level} className="box3d block w-full">
    <Box index={index} emblem={event.emblem} igno={index === 2}>
      <span className="display block text-[0.8125rem] leading-tight sm:text-[0.9375rem]">{event.title}</span>
      <span className="mt-1 block text-[0.8125rem] font-medium">{event.days.length > 1 ? "Both days" : formatDay(event.days[0])}</span>
    </Box>
  </button>
);

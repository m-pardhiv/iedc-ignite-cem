import { useEffect, useState } from "react";
import { fest, formatDay, getFestStatus } from "@/lib/festData";
import StoneText from "@/components/lava/StoneText";

const [y, m, d] = fest.startDate.split("-").map(Number);
const opens = new Date(y, m - 1, d).getTime();
const left = () => {
  const s = Math.max(0, Math.floor((opens - Date.now()) / 1000));
  return [["Days", Math.floor(s / 86400)], ["Hours", Math.floor(s / 3600) % 24], ["Minutes", Math.floor(s / 60) % 60], ["Seconds", s % 60]] as const;
};

/** Time left until the fest, on iron plates between the wheels that the world turns at either side. */
const DoomClock = () => {
  const [now, setNow] = useState(left);
  const { phase } = getFestStatus();
  useEffect(() => {
    if (phase !== "before") return;
    // Kept in step with the wheels, which move on the second.
    let t = 0;
    const tick = () => { setNow(left()); t = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 8); };
    tick();
    return () => window.clearTimeout(t);
  }, [phase]);

  if (phase !== "before") return <h2 className="title text-center"><StoneText>{phase === "during" ? "It has *begun*" : "The dust has *settled*"}</StoneText></h2>;
  return (
    <div className="text-center">
      <h2 className="title"><StoneText>The clock is *ticking*</StoneText></h2>
      <p className="sr-only">{now[0][1]} days until {fest.name}.</p>
      <dl className="mx-auto mt-8 grid max-w-[640px] grid-cols-4 gap-2 sm:gap-4" aria-hidden="true">
        {now.map(([name, n]) => (
          <div key={name} className="plate flex flex-col-reverse px-1 pb-3 pt-4 sm:pb-4 sm:pt-6">
            <dt className="mt-2 text-sm font-semibold text-white/80">{name}</dt>
            <dd className="clock-num overflow-hidden text-[clamp(2.1rem,5.4vw,4.1rem)]"><span key={n} className="clock-flip heated inline-block">{String(n).padStart(2, "0")}</span></dd>
          </div>
        ))}
      </dl>
      <p className="lead mt-6">until {formatDay(fest.startDate, true)}</p>
    </div>
  );
};

export default DoomClock;

import { useEffect, useState, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { fest, festDates, getFestStatus } from "@/lib/festData";
import { useWide } from "@/lib/useWide";
import { useStrike } from "@/components/fest/StrikeTransition";
import StoneText from "@/components/lava/StoneText";

const [y, m, d] = fest.startDate.split("-").map(Number);
const opens = new Date(y, m - 1, d).getTime();

const left = () => {
  const s = Math.max(0, Math.floor((opens - Date.now()) / 1000));
  return [["days", Math.floor(s / 86400)], ["hrs", Math.floor(s / 3600) % 24], ["min", Math.floor(s / 60) % 60], ["sec", s % 60]] as const;
};

/** The fest, visiting the landing stage. It counts down, opens its own page, and leaves once the fest is over. */
const FestGuest = () => {
  const strike = useStrike();
  const wide = useWide();
  const [clock, setClock] = useState(left);
  useEffect(() => {
    const t = window.setInterval(() => setClock(left()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const { phase } = getFestStatus();
  if (phase === "after") return null;

  const enter = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    const box = e.currentTarget.getBoundingClientRect();
    strike({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
  };

  return (
    <aside className="stone stone-slab pointer-events-auto flex w-full items-center justify-between gap-3 p-3 pl-5 lg:block lg:w-[316px] lg:px-8 lg:pb-7 lg:pt-6" aria-label={fest.name}>
      {wide ? (
        <p className="fest-name whitespace-nowrap text-center leading-none"><StoneText>{fest.name.replace(/\S+$/, "*$&*")}</StoneText></p>
      ) : (
        <div className="min-w-0">
          <p className="display edged text-base leading-tight">{fest.name}</p>
          <p className="mt-0.5 text-[0.8125rem] text-white/80">{festDates} {y}</p>
        </div>
      )}
      {phase === "before" ? (
        <dl className="hidden gap-1 min-[430px]:flex lg:mt-4 lg:grid lg:grid-cols-4 lg:gap-0" role="timer" aria-label="Time until the fest opens">
          {clock.map(([unit, n], i) => (
            <div key={unit} className={`flex min-w-[2.4rem] flex-col-reverse text-center lg:min-w-0 ${i === 3 ? "hidden lg:flex" : ""}`}>
              <dt className="text-xs text-white/75">{unit}</dt>
              <dd key={i === 3 ? n : unit} className={`heated display edged text-lg tabular-nums leading-tight lg:text-[1.75rem] ${i === 3 ? "ember" : ""}`}>{String(n).padStart(2, "0")}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="hidden text-sm font-semibold min-[430px]:block lg:mt-3 lg:text-[0.9375rem]">It's on right now.</p>
      )}
      <Link to="/fest" onClick={enter} className="btn stone stone-molten stone-wide shrink-0 !px-4 lg:mt-4 lg:w-full">Enter the fest <ArrowRight size={16} /></Link>
    </aside>
  );
};

export default FestGuest;

import { useEffect, useRef, useState } from "react";
import { Play, RotateCcw } from "lucide-react";
import Emblem from "@/components/fest/Emblem";
import { festEvents } from "@/lib/festData";

const next = (seq: number[]) => { let n = Math.floor(Math.random() * festEvents.length); if (n === seq[seq.length - 1]) n = (n + 1) % festEvents.length; return [...seq, n]; };

/** The five seals light up in an order. Press them back in the same one, and it grows by one each time. */
const Seals = () => {
  const [seq, setSeq] = useState<number[]>([]), [step, setStep] = useState(0), [lit, setLit] = useState<{ i: number; wrong?: boolean } | null>(null);
  const [phase, setPhase] = useState<"ready" | "watch" | "yours" | "over">("ready"), [best, setBest] = useState(0);
  const timers = useRef<number[]>([]);
  const later = (f: () => void, ms: number) => { timers.current.push(window.setTimeout(f, ms)); };
  const stop = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => stop, []);

  const show = (order: number[]) => {
    stop();
    setSeq(order);
    setStep(0);
    setPhase("watch");
    const beat = Math.max(330, 640 - order.length * 32);
    order.forEach((i, k) => { later(() => setLit({ i }), 500 + k * beat); later(() => setLit(null), 500 + k * beat + beat * 0.68); });
    later(() => setPhase("yours"), 500 + order.length * beat);
  };
  const press = (i: number) => {
    if (phase !== "yours") return;
    stop();
    if (i !== seq[step]) {
      setLit({ i, wrong: true });
      setBest((b) => Math.max(b, seq.length - 1));
      setPhase("over");
      later(() => setLit({ i: seq[step] }), 520);
      later(() => setLit(null), 1500);
      return;
    }
    setLit({ i });
    later(() => setLit(null), 260);
    if (step + 1 < seq.length) setStep(step + 1);
    else { setPhase("watch"); later(() => show(next(seq)), 620); }
  };

  const done = seq.length - 1;
  const news = phase === "watch" ? "Watch" : phase === "yours" ? "Your turn" : phase === "over" ? (done ? `${done} in a row${done === best ? ". Your best!" : `. Your best is ${best}`}` : "Not that one") : "";
  return (
    <div className="plate p-6 sm:p-7">
      <h3 className="text-xl">Break the seals</h3>
      <p className="mt-1.5 text-[0.9375rem] leading-snug text-white/85">Five seals, one for each event. Watch the order they light up in, then press them back.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3" role="group" aria-label="The five seals">
        {festEvents.map((e, i) => (
          <button key={e.slug} onClick={() => press(i)} aria-disabled={phase !== "yours"} aria-label={e.title} data-lit={lit?.i === i ? (lit.wrong ? "wrong" : "right") : undefined} className="rune relative h-[clamp(76px,8vw,96px)] w-[clamp(76px,8vw,96px)]">
            <span className="seal seal-rim absolute inset-0" /><span className="seal seal-face absolute inset-[4px]" />
            <Emblem name={e.emblem} colors={["#7f8d89", "#4b5855", "#141c1d"]} className="absolute inset-[25%]" />
            <span className="hot seal-lit absolute inset-0"><span className="seal seal-rim absolute inset-0" /><span className="seal seal-face absolute inset-[4px]" /><Emblem name={e.emblem} colors={["#ff8a35", "#ffd08a", "#3a1006"]} className="absolute inset-[25%]" /></span>
          </button>
        ))}
      </div>
      <div className="mt-6 flex min-h-[48px] items-center justify-between gap-4">
        {phase === "ready" || phase === "over"
          ? <button className="btn stone btn-molten" onClick={() => show(next([]))}>{phase === "over" ? <><RotateCcw size={16} aria-hidden="true" /> Try again</> : <><Play size={16} fill="currentColor" aria-hidden="true" /> Play</>}</button>
          : <p className="clock-num text-2xl"><span className="heated">{seq.length}</span></p>}
        <p role="status" className="text-right font-semibold">{news}</p>
      </div>
    </div>
  );
};

export default Seals;

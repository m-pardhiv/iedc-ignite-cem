import { useState } from "react";
import ignoIdle from "@/assets/igno/idle.webp";
import { ladderGames, ladderPoints } from "@/lib/festData";

const nth = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"}`;

/** Set where your team finishes in each game and watch the total climb. Uses the real scoring rule. */
const LadderToy = () => {
  const [ranks, setRanks] = useState([6, 4, 3]);
  const total = ladderGames.reduce((sum, g, i) => sum + ladderPoints(g.max, ranks[i]), 0);
  return (
    <div className="grid grid-cols-[84px_1fr] gap-5 sm:grid-cols-[120px_1fr] sm:gap-8">
      <div className="relative min-h-[300px]" aria-hidden="true">
        <span className="absolute inset-y-0 left-[22%] w-[7px] rounded-full bg-[#D9C08C]" />
        <span className="absolute inset-y-0 right-[22%] w-[7px] rounded-full bg-[#D9C08C]" />
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className={`absolute inset-x-[22%] h-[7px] rounded-full transition-colors duration-500 ${total >= (i + 1) * 10 ? "bg-flame" : "bg-[#D9C08C]/60"}`} style={{ bottom: `${3 + i * 10}%` }} />
        ))}
        <img src={ignoIdle} alt="" className="absolute left-1/2 h-[104px] w-auto max-w-none -translate-x-1/2 transition-[bottom] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]" style={{ bottom: `calc(${total * 0.72}% - 8px)` }} />
      </div>
      <div>
        <p className="text-[0.9375rem] text-white/80">Where would your team finish?</p>
        <p className="display mt-1 text-[2.75rem] leading-none tabular-nums" aria-live="polite">{Number(total.toFixed(1))}<span className="text-lg font-medium text-white/75"> out of 100</span></p>
        <div className="mt-5 space-y-4">
          {ladderGames.map((g, i) => (
            <label key={g.name} className="block">
              <span className="flex justify-between gap-3 text-[0.9375rem]">
                <span className="font-semibold">{g.name}</span>
                <span className="tabular-nums text-white/80">{nth(ranks[i])}, {Number(ladderPoints(g.max, ranks[i]).toFixed(1))} pts</span>
              </span>
              <input
                type="range" min={1} max={20} value={21 - ranks[i]}
                aria-valuetext={`${nth(ranks[i])} place`}
                onChange={(e) => setRanks((r) => r.map((v, k) => (k === i ? 21 - Number(e.target.value) : v)))}
                className="slider mt-1.5"
                style={{ "--fill": `${((20 - ranks[i]) / 19) * 100}%` } as React.CSSProperties}
              />
            </label>
          ))}
        </div>
      </div>
    </div>
  );
};

export default LadderToy;

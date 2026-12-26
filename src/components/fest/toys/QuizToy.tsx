import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, X } from "lucide-react";

/** General knowledge, only for warming up. None of these come from the real quiz. */
const questions = [
  { topic: "Startups", ask: "A startup launches an MVP first. What does MVP stand for?", options: ["Most valuable player", "Minimum viable product", "Market value proposition"], right: 1 },
  { topic: "Business", ask: "What does a company's burn rate measure?", options: ["How fast it spends its cash", "How fast staff leave", "How fast stock sells out"], right: 0 },
  { topic: "Technology", ask: "Which of these is a number written in binary?", options: ["2049", "1A3F", "1011"], right: 2 },
];

const QuizToy = () => {
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const q = questions[at];
  return (
    <div className="flex min-h-[318px] flex-col">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={at} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.24 }}>
          <p className="text-sm font-semibold text-gold">Warm-up: {q.topic}</p>
          <p className="display mt-2 text-xl leading-snug">{q.ask}</p>
          <ul className="mt-5 space-y-2.5">
            {q.options.map((o, i) => {
              const shown = picked !== null, right = i === q.right, mine = picked === i;
              return (
                <li key={o}>
                  <motion.button
                    onClick={() => !shown && setPicked(i)}
                    aria-disabled={shown}
                    animate={shown && mine && !right ? { x: [0, -7, 7, -4, 4, 0] } : { x: 0 }}
                    transition={{ duration: 0.4 }}
                    className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-[6px] px-4 text-left font-medium transition-colors ${shown && right ? "bg-gold text-ink" : shown && mine ? "bg-[#B9251C] text-white" : shown ? "bg-black/25 text-white/70" : "bg-black/40 hover:bg-black/70"}`}
                  >
                    {o}
                    {shown && right && <Check size={18} className="shrink-0" aria-label="Correct" />}
                    {shown && mine && !right && <X size={18} className="shrink-0" aria-label="Not this one" />}
                  </motion.button>
                </li>
              );
            })}
          </ul>
        </motion.div>
      </AnimatePresence>
      <div className="mt-auto flex min-h-[44px] items-center justify-between gap-4 pt-4" aria-live="polite">
        {picked !== null && (
          <>
            <p className="font-semibold">{picked === q.right ? "Correct." : "Not quite. The gold one is right."}</p>
            <button onClick={() => { setPicked(null); setAt((at + 1) % questions.length); }} className="btn btn-line !min-h-[42px]">Next question <ArrowRight size={16} /></button>
          </>
        )}
      </div>
    </div>
  );
};

export default QuizToy;

import { motion } from "framer-motion";
import { fest, formatDay, getFestStatus } from "@/lib/festData";
import { Match } from "./Match";

/** One match per day left. The first in line is the one burning today. */
const Countdown = () => {
  const status = getFestStatus();

  if (status.phase !== "before") {
    return (
      <p className="title display text-center">
        {status.phase === "during" ? "It's lit. See you there!" : "That's a wrap. See you next time!"}
      </p>
    );
  }

  const { daysLeft } = status;
  return (
    <div className="grid items-end gap-8 md:grid-cols-[auto_1fr] md:gap-14">
      <div className="flex items-end gap-5">
        <p className="display text-[clamp(4rem,8vw,6rem)] leading-[0.76] text-gold">{daysLeft}</p>
        <p className="max-w-[11.5rem] text-[0.9375rem] leading-snug text-white/85">
          {daysLeft === 1 ? "match left. It burns out tonight" : "matches left. One burns out every day"} until {formatDay(fest.startDate)}.
        </p>
      </div>
      {daysLeft <= 45 && (
        <div className="flex flex-wrap items-end justify-between gap-x-1.5 gap-y-8 pt-10" aria-hidden="true">
          {Array.from({ length: daysLeft }, (_, i) => (
            <motion.span
              key={i}
              className="block w-[clamp(9px,1.1vw,14px)] origin-bottom"
              initial={{ y: 40, opacity: 0 }}
              whileInView={{ y: 0, rotate: ((i * 37) % 5) - 2, opacity: 1 }}
              viewport={{ once: true, margin: "0px 0px -8% 0px" }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: i * 0.025 }}
            >
              <Match lit={i === 0} className="block w-full" />
            </motion.span>
          ))}
        </div>
      )}
    </div>
  );
};

export default Countdown;

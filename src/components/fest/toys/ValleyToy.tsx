import { useState } from "react";
import { LayoutGroup, motion } from "framer-motion";
import { Gamepad2, HandHeart, Sparkles, UtensilsCrossed } from "lucide-react";

const stalls = [
  { name: "Food", icon: UtensilsCrossed, stripe: "#FF7A2F" },
  { name: "Games", icon: Gamepad2, stripe: "#FFB347" },
  { name: "Handmade", icon: HandHeart, stripe: "#F7F9F8" },
  { name: "Services", icon: Sparkles, stripe: "#8c9995" },
];
const COUPONS = 6;

const Coupon = ({ id }: { id: number }) => (
  <motion.span layoutId={`coupon-${id}`} transition={{ type: "spring", stiffness: 210, damping: 24 }} className="relative z-10 block h-[22px] w-[40px] rounded-[4px] bg-gold [mask:radial-gradient(4px_at_0_50%,transparent_98%,#000)_left/51%_100%_no-repeat,radial-gradient(4px_at_100%_50%,transparent_98%,#000)_right/51%_100%_no-repeat]">
    <span className="absolute inset-y-[4px] left-1/2 border-l border-dashed border-ink/50" />
  </motion.span>
);

/** Spend a few coupons and see how the street works. */
const ValleyToy = () => {
  const [spent, setSpent] = useState<number[]>([]); // stall index per coupon, in order
  const left = COUPONS - spent.length;
  return (
    <LayoutGroup>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stalls.map((s, i) => (
          <li key={s.name}>
            <button
              onClick={() => left > 0 && setSpent((a) => [...a, i])}
              aria-label={`Spend a coupon at the ${s.name} stall`}
              className="group flex w-full flex-col items-stretch rounded-[10px] text-center"
            >
              <svg viewBox="0 0 120 34" className="relative z-[1] w-full origin-top transition-transform duration-300 group-hover:scale-y-110" aria-hidden="true">
                {Array.from({ length: 6 }, (_, k) => <path key={k} d={`M${k * 20} 0h20v22a10 10 0 0 1-20 0z`} fill={k % 2 ? "#1b2425" : s.stripe} />)}
              </svg>
              <span className="-mt-2 flex h-[122px] flex-col items-center justify-between rounded-b-[10px] bg-black/45 pb-3 pt-6">
                <s.icon size={26} strokeWidth={1.7} className="transition-transform duration-300 group-hover:-translate-y-1" aria-hidden="true" />
                <span className="flex h-[22px] items-center justify-center -space-x-6">{spent.map((at, id) => at === i && <Coupon key={id} id={id} />)}</span>
                <span className="text-sm font-semibold">{s.name}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex min-h-[44px] flex-wrap items-center justify-between gap-3">
        <span className="flex min-h-[22px] gap-2">{Array.from({ length: COUPONS }, (_, id) => id >= spent.length && <Coupon key={id} id={id} />)}</span>
        {left > 0
          ? <p className="text-[0.9375rem] text-white/80">Tap a stall to spend a coupon.</p>
          : <button onClick={() => setSpent([])} className="btn btn-line !min-h-[42px]">Get more coupons</button>}
      </div>
    </LayoutGroup>
  );
};

export default ValleyToy;

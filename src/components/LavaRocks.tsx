import { useRef, type CSSProperties } from "react";
import a from "@/assets/rocks/a.webp";
import aHot from "@/assets/rocks/a-hot.webp";
import b from "@/assets/rocks/b.webp";
import bHot from "@/assets/rocks/b-hot.webp";
import c from "@/assets/rocks/c.webp";
import cHot from "@/assets/rocks/c-hot.webp";
import isle from "@/assets/rocks/isle.webp";
import isleHot from "@/assets/rocks/isle-hot.webp";
import { restUnseen } from "@/lib/rest";
import "./lava-rocks.css";

const looks = { a: [a, aHot, 420 / 599], b: [b, bHot, 420 / 409], c: [c, cHot, 420 / 483], isle: [isle, isleHot, 420 / 394] } as const;

export interface RockSpot {
  look: keyof typeof looks;
  side: "left" | "right";
  /** Down the section, 0 to 1. */
  y: number;
  /** How far across the empty edge its middle is: 0 is the edge of the page, 1 is where the content starts. */
  x: number;
  /** Width as a share of the empty edge. */
  size: number;
}

const Rock = ({ spot: { look, side, y, x, size }, i }: { spot: RockSpot; i: number }) => {
  const ref = useRef<HTMLButtonElement>(null), [cool, hot, shape] = looks[look];
  /** Knocked: it bounces, turns and its lava flares up. */
  const knock = () => {
    const el = ref.current!;
    el.classList.remove("is-knocked");
    void el.offsetWidth; // starts the animation over if it is still going
    el.classList.add("is-knocked");
  };
  return (
    <button
      ref={ref}
      type="button"
      tabIndex={-1}
      onPointerDown={knock}
      onAnimationEnd={(e) => e.animationName === "lava-knock" && ref.current?.classList.remove("is-knocked")}
      className="lava-rock"
      style={{ "--x": x, "--size": size, "--wait": `${-i * 2.3}s`, [side]: 0, top: `${y * 100}%`, "--way": side === "left" ? 1 : -1, aspectRatio: shape } as CSSProperties}
    >
      <span className="lava-body">
        <img src={cool} alt="" loading="lazy" decoding="async" draggable={false} />
        <img src={hot} alt="" loading="lazy" decoding="async" draggable={false} className="lava-hot" />
      </span>
    </button>
  );
};

/** Lava rocks drifting in the empty edges of a section, behind its content. Pictures of the same stone as the 3D scenes. */
const LavaRocks = ({ spots }: { spots: RockSpot[] }) => (
  <div ref={restUnseen} className="lava-rocks" aria-hidden="true">{spots.map((s, i) => <Rock key={i} spot={s} i={i} />)}</div>
);

export default LavaRocks;

import { Fragment } from "react";
import { restUnseen } from "@/lib/rest";
import { FISSURE } from "./fissure";
import "./stone-text.css";

/** A main heading cut from pale stone. *Words between stars* are filled with lava, and a new line starts at \n. */
const StoneText = ({ children: text }: { children: string }) => (
  <span ref={restUnseen} className="stone-text">
    {text.split("*").map((part, i) => i % 2 ? (
      <span key={i} className="molten-word">
        <svg className="fissure" viewBox="0 0 300 28" preserveAspectRatio="none" aria-hidden="true"><path d={FISSURE} /></svg>
        <span className="heated poured">{part}</span>
      </span>
    ) : part && (
      <span key={i} className="carved">{part.split("\n").map((line, l) => <Fragment key={l}>{l > 0 && <br />}{line}</Fragment>)}</span>
    ))}
  </span>
);

export default StoneText;

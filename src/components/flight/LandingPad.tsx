import { useFlight, type Stop } from "@/lib/flight";
import "./flight.css";

/** Where the rocket lands in this section. Give it an empty place: whatever stands above it is what the rocket will cover. */
const LandingPad = ({ stop, className = "" }: { stop: Stop; className?: string }) =>
  useFlight() ? <span data-pad={stop} className={`touchdown ${className}`} aria-hidden="true"><span className="foot" /><span className="top" /><span className="mark" /></span> : null;

export default LandingPad;

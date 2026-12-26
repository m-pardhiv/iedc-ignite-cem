import { Component, lazy, Suspense, useEffect, useState, type ComponentProps, type ReactNode } from "react";
import { gate } from "./gate";

const DoomWorld = lazy(() => import("./world/DoomWorld"));

/** If the 3D fails, only the 3D goes. The page itself stays. */
class Catch extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { gate.built(); this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

/** The 3D world of the fest page. It measures the page, so it starts one step after the page is there. */
const World = ({ onFail, ...world }: ComponentProps<typeof DoomWorld> & { onFail: () => void }) => {
  const [there, setThere] = useState(false);
  useEffect(() => setThere(true), []);
  return there ? <Catch onFail={onFail}><Suspense><DoomWorld {...world} /></Suspense></Catch> : null;
};

export default World;

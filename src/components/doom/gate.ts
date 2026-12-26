/** Keeps the gate that shuts over the screen in step with the world being built behind it. */
let shut = false, built = false;
const onOpen = new Set<() => void>(), onBuilt = new Set<() => void>();
const flush = (set: Set<() => void>) => { const all = [...set]; set.clear(); all.forEach((f) => f()); };

export const gate = {
  shut() { shut = true; built = false; },
  open() { shut = false; flush(onOpen); },
  /** The fest world has drawn its first frame. */
  built() { built = true; flush(onBuilt); },
  whenOpen(f: () => void) { if (!shut) { f(); return () => {}; } onOpen.add(f); return () => { onOpen.delete(f); }; },
  whenBuilt(f: () => void) { if (built) { f(); return () => {}; } onBuilt.add(f); return () => { onBuilt.delete(f); }; },
};

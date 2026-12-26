import { useEffect, useMemo, useRef, useState, type SetStateAction } from "react";

const PREFIX = "iedc-draft-";

/** Every unsaved change in this tab, as text. */
export const drafts = () => Object.keys(sessionStorage).filter((k) => k.startsWith(PREFIX)).map((k) => sessionStorage.getItem(k)).join();

/** Form contents that survive a reload or a stray press of Back. They go once saved, or if the saved version has moved on. */
export function useDraft<T>(name: string, saved: T) {
  const key = PREFIX + name, base = useMemo(() => JSON.stringify(saved), [saved]);
  const [value, setValue] = useState<T>(() => {
    try {
      const kept = JSON.parse(sessionStorage.getItem(key) ?? "null");
      if (kept?.base === base) return kept.value;
    } catch { /* nothing usable was kept */ }
    return saved;
  });
  const [restored, setRestored] = useState(() => JSON.stringify(value) !== base);
  const changed = JSON.stringify(value) !== base;

  // Just saved, or changed by someone else: carry on from the new version.
  const from = useRef(base);
  useEffect(() => {
    if (from.current === base) return;
    from.current = base;
    setValue(saved);
  }, [base, saved]);

  useEffect(() => {
    try {
      if (changed) sessionStorage.setItem(key, JSON.stringify({ base, value }));
      else sessionStorage.removeItem(key);
    } catch { /* storage is full or off; the form still works */ }
  }, [key, base, value, changed]);

  return {
    value, changed, restored,
    set: (next: SetStateAction<T>) => setValue(next),
    /** Changes some fields and leaves the rest. */
    put: (part: Partial<T>) => setValue((v) => ({ ...v, ...part })),
    undo: () => { setValue(saved); setRestored(false); },
    forget: () => sessionStorage.removeItem(key),
  };
}

import { useEffect, useState } from "react";

const WIDE = "(min-width: 1024px)";

/** True from the size where the desktop layouts start (Tailwind's `lg`). */
export function useWide() {
  const [wide, setWide] = useState(() => matchMedia(WIDE).matches);
  useEffect(() => {
    const m = matchMedia(WIDE), on = () => setWide(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return wide;
}

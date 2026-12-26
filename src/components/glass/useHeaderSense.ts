import { useEffect, useLayoutEffect, useState, type RefObject } from "react";
import { useLocation } from "react-router-dom";

export type Tone = "dark" | "light";

/** Sections of the home page, in order, and the link each belongs to. */
const SECTIONS: [id: string, label: string][] = [
  ["home", "Home"], ["intro", "About"], ["programs", "Programs"], ["events", "Events"],
  ["gallery", "Gallery"], ["team", "Team"], ["contact", "Contact"],
];

/** Is the first solid colour painted behind this point a pale one? Orange counts as dark: white reads well on it once dimmed. */
function isPale(header: HTMLElement, x: number, y: number) {
  // Listed from the top down. Anything above the header, like the loading screen, is not behind it.
  const stack = document.elementsFromPoint(x, y);
  for (const el of stack.slice(stack.indexOf(header) + 1)) {
    const parts = getComputedStyle(el).backgroundColor.match(/[\d.]+/g)?.map(Number);
    if (!parts || (parts[3] ?? 1) < 0.6) continue;
    return parts[0] * 0.299 + parts[1] * 0.587 + parts[2] * 0.114 > 175;
  }
  return true;
}

/** Light text over dark pages and the reverse, by majority along the bar. */
function toneBehind(header: HTMLElement): Tone {
  const bar = header.firstElementChild!.getBoundingClientRect();
  const pale = [0.15, 0.5, 0.85].filter((share) => isPale(header, bar.left + bar.width * share, bar.top + 26));
  return pale.length > 1 ? "light" : "dark";
}

function linkFor(pathname: string, hash: string): string | null {
  if (pathname === "/") {
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4 && window.scrollY > 0) return "Contact";
    let current = "Home";
    for (const [id, label] of SECTIONS) {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.35) current = label;
    }
    // Side by side on a wide screen, the programs share the About section. Then it is whichever was asked for.
    if (current === "Programs" && hash !== "#programs" && window.innerWidth >= 1024) return "About";
    return current;
  }
  if (pathname.startsWith("/events")) return "Events";
  if (pathname.startsWith("/gallery")) return "Gallery";
  return null;
}

/** What the header is over: the tone of the page behind it, and which link you are at. */
export function useHeaderSense(header: RefObject<HTMLElement>) {
  const { pathname, hash } = useLocation();
  const [tone, setTone] = useState<Tone>("dark");
  const [current, setCurrent] = useState<string | null>(() => linkFor(pathname, hash));

  const read = () => {
    if (!header.current) return;
    setTone(toneBehind(header.current));
    setCurrent(linkFor(pathname, hash));
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(read, [pathname, hash]);

  useEffect(() => {
    let timer = 0;
    // At most ten reads a second; the last one always lands after scrolling stops.
    const queue = () => {
      timer ||= window.setTimeout(() => { timer = 0; read(); }, 100);
    };
    window.addEventListener("scroll", queue, { passive: true });
    const resize = new ResizeObserver(queue);
    resize.observe(document.body);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", queue);
      resize.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, hash]);

  return { tone, current };
}

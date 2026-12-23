import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { getLenis } from "./lenis";

/** Clears the floating header when jumping to a section. Full-screen sections marked data-flush go right to the top. */
const HEADER_OFFSET = -88;

export function scrollToTarget(target: number | HTMLElement, immediate = false) {
  const top =
    typeof target === "number"
      ? target
      : target.getBoundingClientRect().top + window.scrollY + ("flush" in target.dataset ? 0 : HEADER_OFFSET);
  const lenis = getLenis();
  if (lenis) {
    lenis.resize();
    lenis.scrollTo(top, { immediate });
  } else {
    window.scrollTo({ top, behavior: immediate ? "auto" : "smooth" });
  }
}

/** Scroll position per history entry. New navigations get a new key, so a hit means Back or Forward. */
const positions = new Map<string, number>();

/**
 * Call once per page. Starts new pages at the top, honours #section links
 * (also when arriving from another page) and restores position on Back.
 */
export function usePageScroll() {
  const { hash, key, state } = useLocation();
  const keepScroll = !!state?.keepScroll;
  const mounted = useRef(false);

  useEffect(() => {
    const immediate = !mounted.current;
    mounted.current = true;
    const saved = positions.get(key);
    // In-page state kept in the URL (an opened event) is not a reason to move.
    const stay = !immediate && keepScroll;

    let settle: number | undefined;
    // Two frames: lets the new page lay out before measuring it.
    let raf = requestAnimationFrame(() => {
      if (stay) return;
      raf = requestAnimationFrame(() => {
        if (saved !== undefined) return scrollToTarget(saved, true);
        const el = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
        scrollToTarget(el ?? 0, immediate);
        // Content above can still settle just after a page mounts; line up once more.
        if (el && immediate) settle = window.setTimeout(() => scrollToTarget(el, true), 450);
      });
    });
    const cancelSettle = () => window.clearTimeout(settle);
    window.addEventListener("wheel", cancelSettle, { passive: true, once: true });
    window.addEventListener("touchstart", cancelSettle, { passive: true, once: true });

    const remember = () => positions.set(key, window.scrollY);
    window.addEventListener("scroll", remember, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      cancelSettle();
      window.removeEventListener("wheel", cancelSettle);
      window.removeEventListener("touchstart", cancelSettle);
      window.removeEventListener("scroll", remember);
    };
  }, [hash, key, keepScroll]);
}

/** Pauses page scrolling while an overlay is open. */
export function useScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    getLenis()?.stop();
    return () => getLenis()?.start();
  }, [locked]);
}

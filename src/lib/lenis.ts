/**
 * Global Lenis smooth-scroll setup — initialized ONCE at app root.
 * Synced with GSAP ScrollTrigger so all scroll-driven animations stay in lock-step.
 */
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let lenisInstance: Lenis | null = null;

export function initLenis(): Lenis {
  if (lenisInstance) return lenisInstance;

  lenisInstance = new Lenis({
    duration: 1.2,
    easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    touchMultiplier: 2,
  });

  // Sync Lenis scroll position with GSAP ScrollTrigger
  lenisInstance.on('scroll', ScrollTrigger.update);

  // Drive Lenis via GSAP ticker so they share a single RAF loop
  // Lenis goes first in every frame, so whatever is drawn after it sees where the page has got to.
  gsap.ticker.add((time) => {
    lenisInstance?.raf(time * 1000);
  }, false, true);

  // Prevent GSAP from adding its own RAF (Lenis owns it now)
  gsap.ticker.lagSmoothing(0);

  return lenisInstance;
}

export function destroyLenis(): void {
  if (lenisInstance) {
    lenisInstance.destroy();
    lenisInstance = null;
  }
}

export function getLenis(): Lenis | null {
  return lenisInstance;
}

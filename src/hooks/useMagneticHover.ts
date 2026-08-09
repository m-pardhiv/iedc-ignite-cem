/**
 * useMagneticHover — magnetic repulsion effect for premium CTAs.
 * Call on any button ref; mouse proximity pulls the element toward cursor.
 */
import { useRef, useCallback, RefObject } from 'react';

interface MagneticOptions {
  strength?: number;   // 0–1, default 0.35
  radius?: number;     // px radius of activation, default 80
}

export function useMagneticHover<T extends HTMLElement>(
  options: MagneticOptions = {}
): { ref: RefObject<T>; bind: object } {
  const { strength = 0.35, radius = 80 } = options;
  const ref = useRef<T>(null);
  const animRef = useRef<number>(0);

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      cancelAnimationFrame(animRef.current);
      if (dist < radius) {
        animRef.current = requestAnimationFrame(() => {
          if (!ref.current) return;
          const factor = (1 - dist / radius) * strength;
          ref.current.style.transform = `translate(${dx * factor}px, ${dy * factor}px)`;
          ref.current.style.transition = 'transform 0.15s ease';
        });
      }
    },
    [strength, radius]
  );

  const handleMouseLeave = useCallback(() => {
    cancelAnimationFrame(animRef.current);
    if (ref.current) {
      ref.current.style.transform = '';
      ref.current.style.transition = 'transform 0.45s cubic-bezier(0.34,1.56,0.64,1)';
    }
  }, []);

  return {
    ref,
    bind: {
      onMouseMove: handleMouseMove,
      onMouseLeave: handleMouseLeave,
    },
  };
}

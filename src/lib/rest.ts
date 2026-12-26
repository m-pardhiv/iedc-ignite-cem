let io: IntersectionObserver | undefined;

/**
 * Stops the endless CSS animations in an element while it is off the screen (see [data-rest] in index.css).
 * Use it as the element's ref.
 */
export const restUnseen = (el: Element | null) => {
  if (!el) return;
  io ??= new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
    target.toggleAttribute("data-rest", !isIntersecting);
    if (!target.isConnected) io!.unobserve(target);
  }), { rootMargin: "80px" });
  io.observe(el);
};

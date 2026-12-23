import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Menu, X } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useReducedMotion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import logoImg from "@/assets/images/logo.png";
import { fest } from "@/lib/festData";
import GlassFilter, { canRefract, type GlassFilterHandle } from "@/components/glass/GlassFilter";
import { LiquidLens } from "@/components/glass/liquidLens";
import { useHeaderSense } from "@/components/glass/useHeaderSense";
import "@/components/glass/glass.css";

const navLinks = [
  { label: "Home", to: "/" },
  { label: "About", to: "/#intro" },
  { label: "Events", to: "/#events" },
  { label: "Gallery", to: "/gallery" },
  { label: "Programs", to: "/#programs" },
  { label: "Team", to: "/#team" },
  { label: "Contact", to: "/#contact" },
];
const FEST = "Fest";
const pathTo = (label: string) => navLinks.find((l) => l.label === label)?.to ?? "/fest";

/** The last link chosen and when. Each page mounts its own header, and this lets the next one carry on from it. */
let lastChoice = { label: "", at: -Infinity };
const sinceChoice = () => performance.now() - lastChoice.at;

const Header = () => {
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  /** The link just chosen. Holds the lens there while the page scrolls past other sections. */
  const [chosen, setChosen] = useState<string | null>(() => (sinceChoice() < 1000 ? lastChoice.label : null));
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const still = !!useReducedMotion();

  const header = useRef<HTMLElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const lensEl = useRef<HTMLDivElement>(null);
  const glint = useRef<HTMLElement>(null);
  const ring = useRef<HTMLElement>(null);
  const barFilter = useRef<GlassFilterHandle>(null);
  const lensFilter = useRef<GlassFilterHandle>(null);
  const lens = useRef<LiquidLens | null>(null);
  const items = useRef(new Map<string, HTMLElement>());
  const drag = useRef<{ from: string; x: number; moved: boolean } | null>(null);

  const { tone, current } = useHeaderSense(header);
  const lit = hovered ?? chosen ?? current;
  const litRef = useRef(lit);
  litRef.current = lit;

  const close = () => setOpen(false);
  const itemRef = (label: string) => (el: HTMLElement | null) => {
    if (el) items.current.set(label, el);
    else items.current.delete(label);
  };

  const shine = useCallback(() => {
    if (still) return;
    glint.current?.animate(
      [{ transform: "translateX(-110%)", opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 1, offset: 0.7 }, { transform: "translateX(190%)", opacity: 0 }],
      { duration: 620, delay: 90, easing: "cubic-bezier(0.4, 0, 0.2, 1)" }
    );
  }, [still]);

  // ── The lens, and keeping it lined up with the labels ──
  useLayoutEffect(() => {
    if (!bar.current || !lensEl.current) return;
    const drop = new LiquidLens(bar.current, lensEl.current, lensFilter.current, still);
    lens.current = drop;
    let size = "";
    const align = () => {
      const { clientWidth: w, clientHeight: h } = bar.current!;
      barFilter.current?.set(w, h, 46);
      const now = `${w}:${[...items.current.values()].map((el) => el.offsetWidth).join()}`;
      if (size && now !== size && !drag.current) drop.to(items.current.get(litRef.current ?? "") ?? null, true);
      size = now;
    };
    align();
    const watch = new ResizeObserver(align);
    watch.observe(bar.current);
    items.current.forEach((el) => watch.observe(el));
    if (sinceChoice() < 400) {
      drop.pulse();
      shine();
    }
    return () => {
      watch.disconnect();
      drop.destroy();
    };
  }, [still, shine]);

  useLayoutEffect(() => {
    if (!drag.current?.moved) lens.current?.to(items.current.get(lit ?? "") ?? null);
  }, [lit]);

  // Let go of the chosen link once the page arrives there, or the reader scrolls elsewhere.
  useEffect(() => {
    if (!chosen) return;
    if (chosen === current) return setChosen(null);
    const release = () => setChosen(null);
    const timer = window.setTimeout(release, 2500);
    window.addEventListener("wheel", release, { passive: true });
    window.addEventListener("touchmove", release, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("wheel", release);
      window.removeEventListener("touchmove", release);
    };
  }, [chosen, current]);

  const choose = (label: string) => {
    close();
    setChosen(label);
    lastChoice = { label, at: performance.now() };
    lens.current?.pulse();
    shine();
    const el = items.current.get(label);
    if (still || !el || !bar.current || !ring.current) return;
    const box = el.getBoundingClientRect();
    ring.current.style.left = `${box.left + box.width / 2 - bar.current.getBoundingClientRect().left}px`;
    ring.current.animate(
      [{ transform: "scale(0.1)", opacity: 0.9 }, { transform: "scale(3.2)", opacity: 0 }],
      { duration: 900, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }
    );
  };

  // ── Pointer: light follows it, the lens goes to what it is over, and can be dragged ──
  const labelAt = (target: EventTarget | null) =>
    (target as Element | null)?.closest?.<HTMLElement>("[data-glass-item]")?.dataset.glassItem ?? null;

  const onMove = (e: ReactPointerEvent) => {
    if (e.pointerType === "touch" || !bar.current) return;
    const box = bar.current.getBoundingClientRect();
    bar.current.style.setProperty("--mx", `${e.clientX - box.left}px`);
    bar.current.style.setProperty("--my", `${e.clientY - box.top}px`);
    bar.current.style.setProperty("--near", "1");
    if (!drag.current) setHovered(labelAt(e.target));
  };
  const onLeave = () => {
    bar.current?.style.setProperty("--near", "0");
    if (!drag.current) setHovered(null);
  };

  const endDrag = useRef<() => void>();
  useEffect(() => () => endDrag.current?.(), []);

  const onDown = (e: ReactPointerEvent) => {
    const from = labelAt(e.target);
    if (!from || e.button !== 0) return;
    drag.current = { from, x: e.clientX, moved: false };
    setHovered(from);
    lens.current?.lift(true);

    const nearest = (x: number) => {
      let best = from;
      let gap = Infinity;
      items.current.forEach((el, label) => {
        if (!el.offsetWidth) return;
        const box = el.getBoundingClientRect();
        const d = Math.max(box.left - x, x - box.right, 0);
        if (d < gap) [best, gap] = [label, d];
      });
      return best;
    };
    const move = (ev: PointerEvent) => {
      const d = drag.current;
      if (!d || (!d.moved && Math.abs(ev.clientX - d.x) < 5)) return;
      d.moved = true;
      const label = nearest(ev.clientX);
      const xs = [...items.current.values()].filter((el) => el.offsetWidth).map((el) => el.getBoundingClientRect());
      const x = Math.min(Math.max(ev.clientX, xs[0].left + xs[0].width / 2), xs[xs.length - 1].right - xs[xs.length - 1].width / 2);
      setHovered(label);
      lens.current?.follow(x, items.current.get(label)!);
    };
    const finish = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      drag.current = null;
      endDrag.current = undefined;
      lens.current?.lift(false);
    };
    const cancel = () => {
      finish();
      setHovered(null);
      lens.current?.to(items.current.get(from) ?? null);
    };
    const up = (ev: PointerEvent) => {
      const moved = drag.current?.moved;
      const label = nearest(ev.clientX);
      const over = labelAt(document.elementFromPoint(ev.clientX, ev.clientY));
      const box = bar.current?.getBoundingClientRect();
      finish();
      if (!moved) return ev.pointerType === "touch" ? setHovered(null) : undefined;
      // Pulled well clear of the bar: a change of mind.
      if (!box || ev.clientY < box.top - 60 || ev.clientY > box.bottom + 60) return cancel();
      lens.current?.to(items.current.get(label) ?? null);
      setHovered(over && ev.pointerType !== "touch" ? over : null);
      // Released on the link it started from: the browser's own click follows.
      if (over === from) return;
      choose(label);
      navigate(pathTo(label));
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    endDrag.current = finish;
  };

  const onFocus = (e: FocusEvent) => {
    if (e.target.matches(":focus-visible")) setHovered(labelAt(e.target));
  };

  const itemProps = (label: string) => ({
    ref: itemRef(label),
    draggable: false,
    "data-glass-item": label,
    "data-lit": lit === label || undefined,
    "aria-current": current === label ? ("location" as const) : undefined,
    onClick: () => choose(label),
  });

  return (
    <header ref={header} className="glass fixed inset-x-0 top-3 z-50 px-3 md:top-4 md:px-6" data-tone={tone} data-refract={canRefract || undefined}>
      <div
        ref={bar}
        className="glass-bar mx-auto max-w-[1072px]"
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        onPointerDown={onDown}
        onFocus={onFocus}
        onBlur={() => !drag.current && setHovered(null)}
      >
        <GlassFilter ref={barFilter} id="glass-bar" />
        <GlassFilter ref={lensFilter} id="glass-lens" />
        <div className="glass-body" />
        <div className="glass-rim" aria-hidden="true"><i ref={ring} className="glass-ring" /></div>

        <div className="glass-row">
          <Link to="/" onClick={() => choose("Home")} className="glass-brand flex items-center gap-2 rounded-full">
            <span className="glass-logo"><img src={logoImg} alt="IEDC CEM Logo" className="h-7 w-auto object-contain" /></span>
            <span className="display hidden text-[0.9375rem] sm:block">IEDC Ignite CEM</span>
          </Link>

          <nav className="hidden touch-none items-center lg:flex" aria-label="Main">
            {navLinks.map((l) => (
              <Link key={l.label} to={l.to} className="glass-link" {...itemProps(l.label)}>{l.label}</Link>
            ))}
          </nav>

          <div className="flex items-center gap-1">
            {user && (
              <div className="hidden items-center gap-1 lg:flex">
                <button onClick={() => navigate("/dashboard")} className="btn glass-btn">Dashboard</button>
                <button onClick={signOut} className="btn glass-btn">Logout</button>
              </div>
            )}
            <Link to="/fest" className="btn btn-flame !min-h-[40px] select-none !px-4 !text-sm" {...itemProps(FEST)}>{fest.shortName}</Link>
            <button className="glass-icon grid h-10 w-10 place-items-center rounded-full lg:hidden" onClick={() => setOpen(!open)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open}>
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        <div ref={lensEl} className="glass-lens" aria-hidden="true"><i ref={glint} className="glass-glint" /></div>

        <nav className="glass-sheet lg:hidden" data-closed={!open || undefined} aria-label="Main">
          {navLinks.map((l) => (
            <Link key={l.label} to={l.to} onClick={() => choose(l.label)} aria-current={current === l.label ? "location" : undefined}>{l.label}</Link>
          ))}
          {user && (
            <div className="mt-2 flex gap-2 px-1 pb-1">
              <button onClick={() => { navigate("/dashboard"); close(); }} className="btn btn-flame flex-1">Dashboard</button>
              <button onClick={() => { signOut(); close(); }} className="btn glass-btn flex-1">Logout</button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Header;

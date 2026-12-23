import type { GlassFilterHandle } from "./GlassFilter";

const HEIGHT = 40;
const REST_BEND = 20;

class Spring {
  velocity = 0;
  target: number;
  constructor(public value: number, public stiffness: number, public damping: number) {
    this.target = value;
  }
  step(dt: number) {
    this.velocity += ((this.target - this.value) * this.stiffness - this.velocity * this.damping) * dt;
    this.value += this.velocity * dt;
  }
  snap(value = this.target) {
    this.value = this.target = value;
    this.velocity = 0;
  }
  get resting() {
    return Math.abs(this.target - this.value) < 0.01 && Math.abs(this.velocity) < 0.05;
  }
}

type Place = { left: number; right: number };

/** Every page mounts its own header, so the lens leaves its place here for the next one to pick up. */
let last: Place | null = null;

/**
 * The drop of glass behind the navigation. Its two ends are separate springs:
 * the leading one is quick and the trailing one lags, so it stretches as it
 * leaves, thins out on the way and gathers itself again on arrival.
 */
export class LiquidLens {
  private left = new Spring(last?.left ?? 0, 300, 25);
  private right = new Spring(last?.right ?? 0, 300, 25);
  private lifted = new Spring(0, 420, 24);
  private shown = new Spring(last ? 1 : 0, 260, 32);
  private wobble = new Spring(0, 520, 15);
  private frame = 0;
  private time = 0;

  constructor(private bar: HTMLElement, private el: HTMLElement, private filter: GlassFilterHandle | null, private still: boolean) {
    this.draw();
  }

  private place(item: HTMLElement): Place {
    const origin = this.bar.getBoundingClientRect().left;
    const box = item.getBoundingClientRect();
    return { left: Math.round(box.left - origin), right: Math.round(box.right - origin) };
  }

  /** Flows to an item, or fades away when there is none to sit on. */
  to(item: HTMLElement | null, snap = false) {
    if (!item || !item.offsetWidth) {
      this.shown.target = 0;
      last = null;
      return this.run(snap);
    }
    const next = this.place(item);
    const jump = snap || this.shown.value < 0.05;
    const goingRight = next.left + next.right > this.left.value + this.right.value;
    const lead = goingRight ? this.right : this.left;
    const trail = goingRight ? this.left : this.right;
    [lead.stiffness, lead.damping] = [430, 31];
    [trail.stiffness, trail.damping] = [170, 20];
    this.left.target = next.left;
    this.right.target = next.right;
    if (jump) {
      this.left.snap();
      this.right.snap();
    }
    this.shown.target = 1;
    last = next;
    this.run(snap);
  }

  /** Keeps the lens under a dragging pointer, sized for the item it is passing over. */
  follow(clientX: number, item: HTMLElement) {
    const origin = this.bar.getBoundingClientRect().left;
    const half = item.offsetWidth / 2;
    for (const end of [this.left, this.right]) [end.stiffness, end.damping] = [620, 38];
    this.left.target = clientX - origin - half;
    this.right.target = clientX - origin + half;
    this.run();
  }

  /** Pressing picks the lens up off the bar: it swells and bends more. */
  lift(up: boolean) {
    this.lifted.target = up ? 1 : 0;
    this.run();
  }

  /** The shiver through the glass when a choice lands. */
  pulse() {
    this.wobble.velocity += 26;
    this.run();
  }

  destroy() {
    cancelAnimationFrame(this.frame);
  }

  private get springs() {
    return [this.left, this.right, this.lifted, this.shown, this.wobble];
  }

  private run(snap = false) {
    if (snap || this.still) {
      this.springs.forEach((s) => s.snap());
      return this.draw();
    }
    if (this.frame) return;
    this.time = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    // Fixed small steps keep the springs steady when the page drops frames.
    const elapsed = Math.min(0.05, Math.max(0, now - this.time) / 1000);
    this.time = now;
    const steps = Math.max(1, Math.ceil(elapsed * 240));
    for (let i = 0; i < steps; i++) this.springs.forEach((s) => s.step(elapsed / steps));
    const done = this.springs.every((s) => s.resting);
    if (done) this.springs.forEach((s) => s.snap());
    this.draw();
    this.frame = done ? 0 : requestAnimationFrame(this.tick);
  };

  private draw() {
    const lifted = this.lifted.value;
    const wobble = this.wobble.value;
    const natural = Math.max(1, this.right.target - this.left.target);
    const length = Math.max(HEIGHT * 0.8, this.right.value - this.left.value);
    const stretch = Math.min(1.4, Math.max(-0.3, length / natural - 1));

    const width = length + lifted * 14 + wobble * 8;
    const height = HEIGHT * (1 - stretch * 0.2) + lifted * 20 - wobble * 6;
    const x = (this.left.value + this.right.value - width) / 2;
    const y = (this.bar.clientHeight - height) / 2;

    this.el.style.width = `${width}px`;
    this.el.style.height = `${height}px`;
    this.el.style.transform = `translate(${x}px, ${y}px)`;
    this.el.style.opacity = String(Math.min(1, Math.max(0, this.shown.value)));
    this.el.style.visibility = this.shown.value < 0.01 ? "hidden" : "visible";
    this.filter?.set(width, height, REST_BEND + Math.abs(stretch) * 22 + lifted * 30 + Math.abs(wobble) * 26);
  }
}

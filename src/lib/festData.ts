/**
 * Everything the fest shows on the site comes from this file: the landing
 * stage, the /fest page, the schedule and the registration form.
 *
 *  - Change a time:        edit `schedule`. Times are 24-hour, "HH:MM".
 *  - Change an event:      edit `festEvents`.
 *  - Fees, team sizes, limits and form questions: coordinators change these.
 *    The `entry` values here are the starting point, shown until the live ones load.
 *  - Add fest photos:      drop image files into /images/fest.
 */

export type EmblemName = "bolt" | "star" | "target" | "cup" | "bulb" | "rocket";
export type FestSlug = "business-ladder" | "startup-valley" | "communication-workshop" | "quiz" | "idea-point";

export const fest = {
  name: "IGNITE IEDC CEM Fest",
  /** The two halves of the big 3D lettering on the landing stage. */
  letters: ["IGNITE", "Fest"],
  /** For buttons and other tight spots. */
  shortName: "IGNITE Fest",
  startDate: "2027-01-13",
  endDate: "2027-01-14",
  venue: "College of Engineering Muttathara",
  /** Last day of online registration. */
  registrationCloses: "2027-01-12",
};

export interface FestEvent {
  slug: FestSlug;
  title: string;
  emblem: EmblemName;
  /** One line, for lists and boxes. */
  line: string;
  description: string;
  days: string[];
  /** Shown as is, e.g. "10:00 AM to 12:30 PM". */
  time: string;
  team: string;
  fee: string;
  places: string;
  prize?: string;
  /** Present when the event is on the registration form. */
  entry?: {
    /** Rupees per team. 0 = free. */
    fee: number;
    /** Team mates besides the student filling in the form. */
    mates: { min: number; max: number };
    /** Teams accepted before the form says it is full. */
    limit?: number;
    /** What happens after `limit`. */
    whenFull?: "waitlist" | "close";
    /** The fee can be paid in cash on the day. */
    cash?: boolean;
    /** Not taking registrations until its coordinator opens the form. */
    closed?: boolean;
    /** What the form calls it, when that differs from the event's own title. */
    title?: string;
    note?: string;
  };
}

const [DAY1, DAY2] = [fest.startDate, fest.endDate];

/** In the order they happen. */
export const festEvents: FestEvent[] = [
  {
    slug: "business-ladder",
    title: "Business Ladder",
    emblem: "cup",
    line: "Three games. One hundred points.",
    description: "Twenty teams of four play three games back to back: Newspaper Skyline, the Puzzle Game and City Tycoon. Every game adds to your total, and the highest total out of 100 wins.",
    days: [DAY1],
    time: "10:25 AM to 4:15 PM",
    team: "4 members",
    fee: "₹100 per team",
    places: "20 teams, then a waitlist",
    entry: { fee: 100, mates: { min: 3, max: 3 }, limit: 20, whenFull: "waitlist" },
  },
  {
    slug: "startup-valley",
    title: "Startup Valley",
    emblem: "rocket",
    line: "Student-run stalls, open both days.",
    description: "A street of stalls run by students, selling food, games, handmade things and services. The money is real: you pay with IEDC coupons, and the stalls keep what they earn after a small IEDC share.",
    days: [DAY1, DAY2],
    time: "Open through both days",
    team: "Up to 5 per stall",
    fee: "Free to visit, free to run a stall",
    places: "Open",
    entry: { title: "Run a Startup Valley stall", fee: 0, mates: { min: 0, max: 4 }, closed: true },
  },
  {
    slug: "communication-workshop",
    title: "Communication Workshop",
    emblem: "bolt",
    line: "A hands-on morning with an outside trainer.",
    description: "Two and a half hours of hands-on practice with an outside trainer. Come on your own, no team needed.",
    days: [DAY2],
    time: "10:00 AM to 12:30 PM",
    team: "Individual",
    fee: "Free",
    places: "Limited by hall capacity",
    entry: { fee: 0, mates: { min: 0, max: 0 } },
  },
  {
    slug: "quiz",
    title: "Quiz",
    emblem: "target",
    line: "Startups, business and technology.",
    description: "Teams of two take on 20 to 30 questions about startups, business and technology.",
    days: [DAY2],
    time: "2:20 PM to 3:00 PM",
    team: "2 members",
    fee: "₹20 per team",
    places: "Open",
    entry: { fee: 20, mates: { min: 1, max: 1 }, cash: true },
  },
  {
    slug: "idea-point",
    title: "Idea Point",
    emblem: "bulb",
    line: "Fix one spot on campus.",
    description: "Pick a spot on campus, design an improvement for it, build a model out of scrap and pitch it. Everyone at the fest votes by QR code, and the winning team gets up to ₹2,000 to build the real thing.",
    days: [DAY2],
    time: "2:20 PM to 3:20 PM",
    team: "To be confirmed",
    fee: "₹100 per team",
    places: "About 6 teams",
    prize: "Up to ₹2,000 to build it",
    entry: { fee: 100, mates: { min: 0, max: 4 }, limit: 6, whenFull: "close", note: "The final team size is still being confirmed." },
  },
];

export const festEvent = (slug: string) => festEvents.find((e) => e.slug === slug);

export interface Slot {
  start: string;
  end: string;
  title: string;
  event?: FestSlug;
  note?: string;
}

/** Startup Valley is open throughout, so it is not listed in every slot. */
export const schedule: { date: string; title: string; slots: Slot[]; note?: string }[] = [
  {
    date: DAY1,
    title: "Business Ladder",
    slots: [
      { start: "09:30", end: "10:00", title: "Check-in", note: "Startup Valley stalls set up" },
      { start: "10:00", end: "10:20", title: "Inauguration" },
      { start: "10:25", end: "11:10", title: "Game 1: Newspaper Skyline", event: "business-ladder" },
      { start: "11:15", end: "12:40", title: "Game 2: Puzzle Game", event: "business-ladder" },
      { start: "12:40", end: "13:20", title: "Lunch" },
      { start: "13:30", end: "15:45", title: "Game 3: City Tycoon", event: "business-ladder" },
      { start: "15:50", end: "16:15", title: "Business Ladder results and prizes", event: "business-ladder" },
    ],
  },
  {
    date: DAY2,
    title: "Workshop, Quiz and Idea Point",
    note: "Afternoon times on this day may shift a little.",
    slots: [
      { start: "09:30", end: "10:00", title: "Set-up" },
      { start: "10:00", end: "12:30", title: "Communication Workshop", event: "communication-workshop" },
      { start: "12:30", end: "14:20", title: "Lunch", note: "Idea Point teams set up their models" },
      { start: "14:20", end: "15:00", title: "Quiz", event: "quiz", note: "Indoors" },
      { start: "14:20", end: "15:20", title: "Idea Point pitches and public vote", event: "idea-point", note: "Outdoors" },
      { start: "15:40", end: "16:15", title: "Closing", note: "Idea Point, Startup Valley and quiz results" },
    ],
  },
];

/** The three Business Ladder games and what each is worth. */
export const ladderGames = [
  { name: "Newspaper Skyline", max: 20 },
  { name: "Puzzle Game", max: 30 },
  { name: "City Tycoon", max: 50 },
];
/** First of 20 teams takes the full points, and each place below loses a twentieth. */
export const ladderPoints = (max: number, rank: number) => (max * (21 - rank)) / 20;

const festGlob = import.meta.glob("../../images/fest/*.{jpeg,jpg,png,webp}", { eager: true, import: "default" });
export const festPhotos = Object.values(festGlob) as string[];

/* ── Dates ─────────────────────────────────────────────────── */

const parseDay = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const formatDay = (iso: string, withWeekday = false) =>
  parseDay(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", ...(withWeekday && { weekday: "long" }) });

export const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
/** 810 or "13:30" becomes "1:30 PM" */
export const clock = (at: string | number) => {
  const t = typeof at === "number" ? at : minutes(at);
  const h = Math.floor(t / 60);
  return `${h % 12 || 12}:${String(Math.round(t % 60)).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

/** "13–14 January" (or "30 January – 1 February" across months) */
export const festDates = (() => {
  const a = parseDay(fest.startDate), b = parseDay(fest.endDate);
  if (a.getTime() === b.getTime()) return formatDay(fest.startDate);
  if (a.getMonth() === b.getMonth()) return `${a.getDate()}–${formatDay(fest.endDate)}`;
  return `${formatDay(fest.startDate)} – ${formatDay(fest.endDate)}`;
})();

export const festDayNumbers = (() => {
  const a = parseDay(fest.startDate).getDate(), b = parseDay(fest.endDate).getDate();
  return a === b ? `${a}` : `${a}–${b}`;
})();

export const festMonthYear = parseDay(fest.startDate).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

const midnight = (now: Date) => new Date(now.getFullYear(), now.getMonth(), now.getDate());

export type FestStatus = { phase: "before"; daysLeft: number } | { phase: "during" } | { phase: "after" };

export function getFestStatus(now = new Date()): FestStatus {
  const today = midnight(now), start = parseDay(fest.startDate);
  if (today < start) return { phase: "before", daysLeft: Math.round((start.getTime() - today.getTime()) / 86_400_000) };
  return today <= parseDay(fest.endDate) ? { phase: "during" } : { phase: "after" };
}

export const registrationClosed = (now = new Date()) => midnight(now) > parseDay(fest.registrationCloses);

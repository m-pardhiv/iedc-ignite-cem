import StoneText from "@/components/lava/StoneText";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import ignoWave from "@/assets/igno/wave.webp";
import EmberField from "@/components/EmberField";
import Reveal from "@/components/Reveal";
import type { IntroHandle } from "@/components/three/IntroScene";
import type { ShapeHandle } from "@/components/three/ShapesScene";
import { flight, useFlight } from "@/lib/flight";
import { canRender3D } from "@/lib/webgl";
import { sceneMargin, useOnScreen } from "@/lib/useOnScreen";
import ProgramList from "./ProgramList";
import SosGame, { type Turn } from "./SosGame";
import { emptyBoard, findSos, ignoMove, isFull, put, type Board, type Letter, type Mark, type Player } from "./sos";

const ShapesScene = lazy(() => import("@/components/three/ShapesScene"));
const IntroScene = lazy(() => import("@/components/three/IntroScene"));
const pokes = ["hop", "spin", "dizzy", "wave"] as const;
const pillars = ["Innovation", "Entrepreneurship", "Community"];

/** Igno brings the programs in once per visit. After that they are simply there. */
let brought = false;

/** Who we are, with three podiums to play with under it, the core programs that belong to them beside it, and Igno with a game on the side. */
const Intro = () => {
  const stage = useRef<HTMLDivElement>(null), pad = useRef<HTMLSpanElement>(null);
  const act = useRef<ShapeHandle | null>(null);
  const near = useOnScreen(stage, sceneMargin("100px"));
  const inView = useOnScreen(stage, "-35% 0px");
  const reduced = useReducedMotion();
  const fly = useFlight();
  const [has3D] = useState(canRender3D);
  const [current, setCurrent] = useState(-1);
  const greeted = useRef(false);
  const pick = useCallback((i: number) => {
    greeted.current = true;
    setCurrent(i);
    act.current?.(i);
    if (i === 1) flight.hop?.();
  }, []);

  // The bulb comes on by itself the first time you get here.
  useEffect(() => {
    if (!inView || greeted.current) return;
    const t = window.setTimeout(() => !greeted.current && pick(0), reduced ? 0 : 700);
    return () => window.clearTimeout(t);
  }, [inView, reduced, pick]);

  /** Keeps the rocket's landing spot on top of the middle podium and, on a wide screen, the first podium's edge in line with the heading. */
  const fit = useCallback((foot: number, unit: number, inset: number) => {
    if (stage.current) stage.current.style.transform = innerWidth >= 1024 ? `translateX(${-inset.toFixed(1)}px)` : "";
    if (!pad.current) return;
    pad.current.style.top = `calc(50% + ${foot.toFixed(1)}px)`;
    pad.current.style.width = `${(unit * 3.9).toFixed(1)}px`;
  }, []);

  /* ── The programs, pulled in by Igno ── */
  const area = useRef<HTMLDivElement>(null), panel = useRef<HTMLDivElement>(null), slider = useRef<HTMLDivElement>(null), board = useRef<HTMLDivElement>(null);
  const scene = useRef<IntroHandle | null>(null);
  const [home] = useState(() => brought || !!reduced);
  const [ready, setReady] = useState(false);
  const [pull, setPull] = useState<"wait" | "go" | "done">(() => (brought || reduced || !has3D ? "done" : "wait"));
  const running = useOnScreen(area, sceneMargin("-6% 0px"));
  const seen = useOnScreen(panel, "-30% 0px"), passing = useOnScreen(panel), atBoard = useOnScreen(board, "-12% 0px");
  const onReady = useCallback(() => setReady(true), []);
  const settled = useCallback(() => { brought = true; setPull("done"); }, []);

  useEffect(() => {
    if (pull !== "wait" || !seen) return;
    if (ready && scene.current) {
      setPull("go");
      scene.current.tow(settled);
      return;
    }
    // Still loading: the words matter more than the entrance.
    const t = window.setTimeout(settled, 900);
    return () => window.clearTimeout(t);
  }, [pull, seen, ready, settled]);
  const hurry = useCallback(() => {
    scene.current?.skip();
    settled();
  }, [settled]);
  useEffect(() => { if (pull === "go" && !passing) hurry(); }, [pull, passing, hurry]);
  // Arrived at the game from below, or flicked past the programs: there is nothing left to wait for.
  useEffect(() => {
    if (pull === "wait" && atBoard && !seen && panel.current!.getBoundingClientRect().bottom < innerHeight * 0.32) settled();
  }, [pull, atBoard, seen, settled]);

  /* ── SOS ── */
  const [marks, setMarks] = useState<Board>(emptyBoard);
  const [turn, setTurn] = useState<Turn>("you");
  const [winner, setWinner] = useState<Player | null>(null);
  const [letter, setLetter] = useState<Letter>("S");
  const first = useRef<Player>("you"), poked = useRef(0);
  const line = turn === "over" ? findSos(marks) : null;

  const place = useCallback((b: Board, at: number, mark: Mark) => { const next = put(b, at, mark); setMarks(next); return next; }, []);
  /** After a letter is down: someone has won, the board is full, or it is the other one's turn. */
  const pass = useCallback((b: Board, by: Player) => {
    if (findSos(b)) { setWinner(by); setTurn("over"); }
    else if (isFull(b)) setTurn("over");
    else setTurn(by === "you" ? "igno" : "you");
  }, []);
  const now = useRef(marks);
  now.current = marks;
  const written = useCallback(() => pass(now.current, "igno"), [pass]);
  const answer = useCallback((b: Board) => {
    const move = ignoMove(b);
    place(b, move.at, { letter: move.letter, by: "igno" });
    if (!has3D) window.setTimeout(written, 450);
  }, [place, written, has3D]);
  const play = (at: number) => {
    if (turn !== "you" || marks[at]) return;
    const next = place(marks, at, { letter, by: "you" });
    pass(next, "you");
    if (!findSos(next) && !isFull(next)) answer(next);
  };
  const again = () => {
    const b = emptyBoard();
    first.current = first.current === "you" ? "igno" : "you";
    setMarks(b);
    setWinner(null);
    setTurn(first.current);
    if (first.current === "igno") answer(b);
  };

  return (
    <section id="intro" data-flush className="stage-bg overflow-hidden pb-12 pt-24 [--gx:30%] [--gy:62%] lg:flex lg:min-h-[100svh] lg:items-center lg:pb-14 lg:pt-28">
      <EmberField />
      <div className="wrap grid gap-12 lg:grid-cols-2 lg:gap-14 xl:!max-w-[min(1560px,calc(100vw-7.5rem))] xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_300px] min-[1400px]:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_300px] 2xl:!grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_300px] xl:gap-11 [&>*]:min-w-0 2xl:gap-14">
        <Reveal className="-mb-9 lg:col-span-2 lg:-mb-10 xl:-mb-7 2xl:-mb-9">
          <h2 className="display text-[clamp(2.35rem,4vw,4rem)] leading-[1.06] xl:text-[clamp(2.5rem,3.5vw,4rem)]"><StoneText>Build the *Future* From Here.</StoneText></h2>
        </Reveal>
        <Reveal delay={0.05} className="-mb-7 lg:-mb-8 lg:max-xl:col-span-2 xl:col-start-1 xl:row-start-2 xl:-mb-5 2xl:-mb-8">
          <p className="max-w-[46ch] lg:max-w-[62ch] text-[0.9375rem] leading-relaxed text-white/85 lg:text-[1.0625rem]">
            Where innovative ideas become successful startups. Hackathons, mentorship, and real-world startup fuel for the{" "}
            <strong className="font-semibold text-white">next generation of founders.</strong>
          </p>
        </Reveal>
        <Reveal delay={0.1} className="lg:max-xl:col-span-2 xl:col-start-1 xl:row-start-3">
          <div className="flex flex-wrap gap-2.5">
            <Link to="/#contact" className="btn btn-flame">Connect With Us <ArrowRight size={16} /></Link>
            <Link to="/#events" className="btn btn-line">Explore Events</Link>
          </div>
        </Reveal>

        {/* On a wide screen the programs start level with the buttons and run down beside this, with room to open one without moving anything else. */}
        <div ref={stage} className={`-mt-6 lg:mt-0 lg:max-w-[525px] xl:col-start-1 xl:row-start-4 ${has3D ? "xl:w-[106%] xl:min-h-[425px] min-[1400px]:min-h-[330px]" : ""}`}>
          {has3D && (
            <div className="relative h-[190px] sm:h-[300px] lg:h-[clamp(200px,25.5vh,245px)]">
              <Suspense><ShapesScene active={near} handle={act} current={current} onPick={pick} onFit={fit} rocket={!fly} /></Suspense>
              {fly && <span ref={pad} data-pad="intro" className="pointer-events-none absolute left-1/2 top-1/2 h-0 -translate-x-1/2" aria-hidden="true" />}
            </div>
          )}
          <ul className="grid grid-cols-3">
            {pillars.map((p, i) => (
              <li key={p} className="text-center">
                <button
                  onClick={() => pick(i)}
                  aria-pressed={current === i}
                  className={`min-h-[40px] rounded-full px-2 text-[0.8125rem] font-semibold transition-colors sm:px-4 sm:text-[0.9375rem] xl:max-2xl:px-2.5 xl:max-2xl:text-[0.8125rem] ${current === i ? "bg-white/[0.12] text-white" : "text-white/75 hover:text-white"}`}
                >
                  {p}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* On a phone the scene covers only these two, so there is less to draw. */}
        <div className="relative grid gap-12 lg:static lg:contents">
          <div ref={area} className="pointer-events-none absolute -inset-x-6 -bottom-12 top-0 z-10 lg:inset-0">
            {has3D && (
              <Suspense>
                <IntroScene
                  active={running} onReady={onReady} handle={scene} area={area} panel={panel} slider={slider} board={board}
                  marks={marks} line={line} winner={winner} onWritten={written} shown={pull === "done"} called={pull === "done" && atBoard} home={home} calm={!!reduced}
                />
              </Suspense>
            )}
          </div>

          <div ref={panel} className={`relative min-w-0 lg:static ${has3D ? "xl:h-0 xl:min-h-full" : ""} xl:col-start-2 xl:row-span-2 xl:row-start-3 xl:pt-2 2xl:-ml-[45px] min-[1700px]:-ml-[78px] min-[1700px]:pr-[50px]`}>
            {/* The menu's Programs link. Beside each other, it stops where About does. */}
            <span id="programs" className="absolute top-0 lg:top-[88px]" aria-hidden="true" />
            <div ref={slider} onFocusCapture={() => pull !== "done" && hurry()} className={pull === "wait" ? "opacity-0" : pull === "done" ? "transition-opacity duration-500" : ""}>
              <h3 className="mb-3 text-lg leading-tight lg:mb-4 lg:text-xl">Core Programs</h3>
              <ProgramList lit={current} onWake={pick} />
            </div>
          </div>

          {/* Out of the way until the programs have gone past. */}
          <div onFocusCapture={() => pull !== "done" && hurry()} className={`min-w-0 self-center transition-opacity duration-500 lg:max-xl:col-span-2 xl:col-start-3 xl:row-span-3 xl:row-start-2 xl:-mt-10 xl:self-start min-[1700px]:relative min-[1700px]:right-[50px] ${pull === "done" ? "" : "pointer-events-none opacity-0"}`}>
            <SosGame board={board} marks={marks} turn={turn} winner={winner} letter={letter} drawn={has3D} poke={() => scene.current?.react(pokes[poked.current++ % pokes.length])} onLetter={setLetter} onPlay={play} onAgain={again}>
              <img src={ignoWave} alt="" className="absolute left-0 top-2 h-[150px] w-auto" />
            </SosGame>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Intro;

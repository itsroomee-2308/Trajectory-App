"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CHAPTERS, type Answers } from "@/lib/questions";
import { AlreadyUsedError, checkJob, clearJob, loadDraft, saveReport, savedJob, startReport, type JobStatus, type Stage } from "@/lib/submit";
import { markUsedLocally } from "@/lib/identity";
import { CHAPTER_TINT, ChapterIcon, GuideOrb } from "@/components/journey/Art";
import { inr } from "@/lib/engine/util";

/** The five real stages, in the order the server goes through them. */
const STAGES: { id: Exclude<Stage, "done">; name: string; doing: string }[] = [
  { id: "understanding", name: "Understanding you", doing: "Scoring your answers across six areas of life and running 4,000 simulations of your money." },
  { id: "reading", name: "Reading between the lines", doing: "Our AI is reading every answer you gave, alongside public data from the IMF, RBI, PLFS, ICMR and more." },
  { id: "connecting", name: "Connecting the dots", doing: "Writing your trajectory identity, the insights that matter most, and how each part of your life affects the others." },
  { id: "exploring", name: "Exploring possibilities", doing: "Writing your forecasts: the next 1–3 years, 3–7 years and beyond, with the odds for each." },
  { id: "mapping", name: "Mapping your next chapter", doing: "Building your roadmap: phases, actions, milestones and what could derail them." },
];
const order = (s?: Stage) => (s === "done" ? STAGES.length : Math.max(0, STAGES.findIndex((x) => x.id === s)));

const QUESTIONS_TO_SIT_WITH = [
  "If nothing changed for five years, which part of your life would you regret most?",
  "What's one thing you already know you should do, but keep postponing?",
  "Who would you call first if things went badly wrong tomorrow?",
  "What would you do with an extra five hours every week?",
  "Which of your habits would you not want your child to copy?",
  "What are you tolerating that you'd never choose today?",
];
const LIFE_INSIGHTS = [
  "Money stress and sleep feed each other: worry shortens sleep, and short sleep makes worse money decisions.",
  "Most careers don't stall from one bad decision — they stall from years without a deliberate one.",
  "An emergency fund isn't about returns. It's about never having to borrow at 16% in a bad month.",
  "Small monthly differences compound: ₹5,000 a month invested for 10 years at 9% grows to about ₹9.7 lakh.",
  "In India, about 1 in 9 adults has diabetes and another 1 in 7 has prediabetes (ICMR-INDIAB).",
  "Loneliness predicts health outcomes about as strongly as some well-known physical risk factors.",
];

/** Short observations built from the person's own answers (only things they told us). */
function observations(a: Answers): string[] {
  const out: string[] = [];
  const n = (id: string) => (typeof a[id] === "number" ? (a[id] as number) : null);
  const name = typeof a.A01 === "string" && a.A01 ? a.A01 : "";
  if (a.C13 === "60+") out.push("You work more than 60 hours a week. We're looking at what that costs your health and relationships.");
  if (a.C13 === "51-60") out.push("You work 51–60 hours a week. We're weighing what that time is buying you.");
  const inc = n("M01"), ess = n("M05");
  if (inc && ess !== null) out.push(`You bring in about ${inr(inc)} a month and spend about ${inr(ess + (n("M06") ?? 0))}. Every simulated future starts there.`);
  if (a.M20 === "yes" && n("M20A")) out.push(`You're planning a ${inr(n("M20A")!)} loan. We're testing what it does to your next ten years.`);
  if (typeof a.W01 === "number") out.push(`You rated your wellbeing ${a.W01}/10 lately. That shapes how much change is realistic right now.`);
  if (a.A07 === "fully") out.push("People depend on your income. That raises the stakes on every money decision in your roadmap.");
  if (a.H06 === "0") out.push("You don't get 30 minutes of movement on any day. That's one of the cheapest things to change.");
  if (a.R13 === "0") out.push("You told us there's no one to call at 2 a.m. We're treating that as part of your safety net.");
  if (Array.isArray(a.F01) && a.F01.length) out.push(`You want to improve ${a.F01.length > 1 ? "these first" : "this first"}: ${a.F01.map((x) => ({ career: "career", finance: "money", health: "health", mind: "mind", relationships: "relationships", purpose: "purpose" })[x as string] ?? x).join(", ")}. Your roadmap will start there.`);
  if (typeof a.F03T === "string" && a.F03T) out.push(`${name ? name + ", your" : "Your"} five-year picture: “${a.F03T.slice(0, 110)}${a.F03T.length > 110 ? "…" : ""}” — we're mapping the route.`);
  return out;
}

export default function Generating() {
  const router = useRouter();
  const [job, setJob] = useState<JobStatus | null>(null);
  const [jobId, setJobId] = useState<string | null | undefined>(undefined);
  const [error, setError] = useState("");
  const [offline, setOffline] = useState(false);
  const [finished, setFinished] = useState(false);
  const [tick, setTick] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const restarted = useRef(false);

  // Find the job this browser started (so the person can leave and come back).
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- reading browser state on first load */
    setJobId(savedJob());
    setAnswers(loadDraft()?.answers ?? {});
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  // Poll the server for the real stage.
  useEffect(() => {
    if (!jobId || finished) return;
    let stop = false;
    let failures = 0;
    const poll = async () => {
      while (!stop) {
        const j = await checkJob(jobId);
        if (stop) return;
        if (!j) {
          if (++failures >= 3) setOffline(true);
        } else {
          failures = 0;
          setOffline(false);
          if (j.status === "missing" && !restarted.current) {
            // The server restarted and lost the job: resend the saved answers once, automatically.
            restarted.current = true;
            try {
              const id = await startReport(loadDraft()?.answers ?? {});
              setJobId(id);
              return;
            } catch (e) {
              if (e instanceof AlreadyUsedError) {
                markUsedLocally();
                router.push("/assessment");
                return;
              }
              setError((e as Error).message);
              return;
            }
          }
          if (j.status === "missing" || j.status === "failed") {
            setError(j.error || "Something went wrong while building your report.");
            return;
          }
          setJob(j);
          if (j.status === "done") {
            const result = j.result as { kind: string; writer?: { source?: string } };
            clearJob();
            if (result.kind === "crisis") {
              router.push("/support");
              return;
            }
            if (result.writer?.source === "gemini") markUsedLocally();
            saveReport(result);
            setFinished(true);
            setTimeout(() => router.push("/report"), 2200);
            return;
          }
        }
        await new Promise((r) => setTimeout(r, 2500));
      }
    };
    poll();
    return () => {
      stop = true;
    };
  }, [jobId, finished, router]);

  // Rotate thoughts every 7 seconds.
  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 7000);
    return () => clearInterval(t);
  }, []);

  const thoughts = useMemo(() => {
    const obs = observations(answers);
    const mix: { kind: string; text: string }[] = [];
    const max = Math.max(obs.length, QUESTIONS_TO_SIT_WITH.length, LIFE_INSIGHTS.length);
    for (let i = 0; i < max; i++) {
      if (obs[i]) mix.push({ kind: "From your answers", text: obs[i] });
      if (LIFE_INSIGHTS[i]) mix.push({ kind: "Worth knowing", text: LIFE_INSIGHTS[i] });
      if (QUESTIONS_TO_SIT_WITH[i]) mix.push({ kind: "A question to sit with", text: QUESTIONS_TO_SIT_WITH[i] });
    }
    return mix;
  }, [answers]);
  const thought = thoughts[tick % Math.max(1, thoughts.length)];

  if (jobId === undefined) return <div className="flex-1" />;

  if (jobId === null && !finished)
    return (
      <div className="mx-auto flex max-w-lg flex-1 flex-col justify-center px-6 py-24 text-center">
        <h1 className="text-2xl font-extrabold">Nothing is being built right now</h1>
        <p className="mt-3 text-navy-500">Either your report is ready, or it was started more than 30 minutes ago in another browser.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/report" className="rounded-full bg-teal-700 px-6 py-3 font-semibold text-white">
            Open my report
          </Link>
          <Link href="/assessment" className="rounded-full px-6 py-3 font-semibold text-teal-700 hover:bg-teal-50">
            Back to my journey
          </Link>
        </div>
      </div>
    );

  const current = finished ? STAGES.length : order(job?.stage);
  const queued = job?.status === "queued" && (job.position ?? 0) > 0;
  const words = Math.round((job?.written ?? 0) / 6.5);
  const stage = STAGES[Math.min(current, STAGES.length - 1)];
  const elapsed = job?.elapsedSeconds ?? 0;

  const retry = async () => {
    setError("");
    restarted.current = true;
    try {
      const id = await startReport(loadDraft()?.answers ?? {});
      setJob(null);
      setJobId(id);
    } catch (e) {
      if (e instanceof AlreadyUsedError) {
        markUsedLocally();
        router.push("/assessment");
      } else setError((e as Error).message);
    }
  };

  return (
    <div className="mx-auto grid w-full max-w-5xl flex-1 gap-10 px-5 py-10 lg:grid-cols-[1.15fr_1fr] lg:py-16" aria-live="polite">
      <section className="flex flex-col items-center text-center lg:items-start lg:text-left">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-700">{finished ? "Done" : queued ? "In line" : `Stage ${current + 1} of ${STAGES.length}`}</p>
        <h1 className="mt-2 text-3xl font-extrabold leading-tight sm:text-4xl">{finished ? "Your picture is ready." : queued ? "You're in line" : stage.name}</h1>
        <div className="my-8 w-full max-w-sm">
          <StageArt stage={finished ? "done" : queued ? "reading" : stage.id} />
        </div>
        <p className="max-w-md text-[17px] leading-relaxed text-navy-700">
          {finished
            ? "Opening your Life Dashboard…"
            : queued
              ? `A few people are getting their reports right now. You're number ${job?.position} in line — it usually moves within a minute or two.`
              : job?.retrying
                ? "The AI was busy, so we're asking again. Nothing is lost — your answers are safe."
                : stage.doing}
        </p>
        {!finished && !error && (
          <p className="mt-3 text-sm text-navy-500">
            {words > 20 && current >= 2 ? `About ${words.toLocaleString("en-IN")} words written so far · ` : ""}
            {elapsed >= 5 ? `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")} elapsed · ` : ""}
            usually 1–4 minutes
          </p>
        )}
        {offline && !error && <p className="mt-4 rounded-2xl bg-amber-soft px-4 py-3 text-[15px] text-amber-700">We can&apos;t reach Roomee right now. Your report keeps building on our side — we&apos;ll reconnect automatically.</p>}
        {error && (
          <div className="mt-6 w-full max-w-md rounded-2xl bg-red-soft px-5 py-4 text-left">
            <p className="text-[15px] text-red-700">{error}</p>
            <div className="mt-3 flex gap-2">
              <button onClick={retry} className="rounded-full bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800">
                Try again
              </button>
              <Link href="/assessment" className="rounded-full px-5 py-2.5 text-sm font-semibold text-navy-700 hover:bg-white">
                Back to my answers
              </Link>
            </div>
          </div>
        )}
      </section>

      <aside className="flex flex-col gap-6">
        <ol className="rounded-3xl bg-white p-5 sm:p-6">
          {STAGES.map((s, i) => {
            const state = i < current ? "done" : i === current && !queued ? "active" : "todo";
            return (
              <li key={s.id} className="flex items-center gap-3 py-2.5">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold transition-all duration-500 ${
                    state === "done" ? "unlock bg-teal-600 text-white" : state === "active" ? "guide-pulse bg-teal-50 text-teal-700 ring-2 ring-teal-600" : "bg-ivory text-navy-300"
                  }`}
                >
                  {state === "done" ? "✓" : i + 1}
                </span>
                <span className={`flex-1 text-[15px] ${state === "todo" ? "text-navy-300" : "font-semibold text-navy"}`}>{s.name}</span>
                {state === "active" && <span className="relative h-1.5 w-14 overflow-hidden rounded-full bg-teal-50 sweep" aria-label="in progress" />}
              </li>
            );
          })}
        </ol>

        {!finished && thought && (
          <div key={tick} className="fade-up rounded-3xl bg-teal-50 p-6">
            <div className="flex items-center gap-2">
              <GuideOrb size={26} />
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-800">{thought.kind}</p>
            </div>
            <p className="mt-3 font-display text-lg font-semibold leading-snug text-navy">{thought.text}</p>
          </div>
        )}
        {!finished && <p className="text-sm leading-relaxed text-navy-500">You can close this page. Your report keeps building — come back to this page in the same browser within 30 minutes to see it.</p>}
      </aside>
    </div>
  );
}

/** One animation per stage, drawn from brand shapes. */
function StageArt({ stage }: { stage: Stage }) {
  const box = "relative mx-auto aspect-square w-full max-w-[300px]";
  if (stage === "understanding")
    return (
      <div className={box}>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="breathe absolute h-40 w-40 rounded-full bg-teal-50" />
          <GuideOrb size={72} />
        </div>
        {CHAPTERS.map((c, i) => (
          <div key={c.id} className="absolute left-1/2 top-1/2 -ml-4 -mt-4" style={{ transform: `rotate(${i * 45}deg) translateX(110px) rotate(${-i * 45}deg)` }}>
            <span className="fade-in flex h-8 w-8 items-center justify-center rounded-full" style={{ background: CHAPTER_TINT[c.id].bg, color: CHAPTER_TINT[c.id].ink, animationDelay: `${i * 150}ms` }}>
              <ChapterIcon id={c.id} size={16} />
            </span>
          </div>
        ))}
      </div>
    );
  if (stage === "reading")
    return (
      <div className={box}>
        <div className="absolute inset-[12%] rounded-3xl bg-white p-6 shadow-sm">
          {[90, 70, 85, 55, 80, 65, 75].map((w, i) => (
            <div key={i} className="relative mb-3 h-2.5 overflow-hidden rounded-full bg-navy/5 sweep" style={{ width: `${w}%`, animationDelay: `${i * 0.2}s` }} />
          ))}
        </div>
        <div className="absolute bottom-[4%] right-[4%]">
          <GuideOrb size={56} pulse />
        </div>
      </div>
    );
  if (stage === "connecting") {
    const pts = CHAPTERS.map((c, i) => {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      return { c, x: 150 + Math.cos(a) * 105, y: 150 + Math.sin(a) * 105 };
    });
    const links = [[0, 2], [1, 4], [2, 5], [3, 4], [5, 1], [6, 7], [2, 6], [0, 3], [4, 7]];
    return (
      <svg viewBox="0 0 300 300" className={box}>
        {links.map(([a, b], i) => (
          <line key={i} x1={pts[a].x} y1={pts[a].y} x2={pts[b].x} y2={pts[b].y} stroke="#12937a" strokeWidth="2" strokeLinecap="round" className="draw" style={{ ["--len" as string]: 240, animationDelay: `${i * 0.25}s` }} />
        ))}
        {pts.map((p) => (
          <g key={p.c.id}>
            <circle cx={p.x} cy={p.y} r="19" fill={CHAPTER_TINT[p.c.id].bg} />
            <g transform={`translate(${p.x - 9} ${p.y - 9})`} color={CHAPTER_TINT[p.c.id].ink}>
              <ChapterIcon id={p.c.id} size={18} />
            </g>
          </g>
        ))}
      </svg>
    );
  }
  if (stage === "exploring")
    return (
      <svg viewBox="0 0 300 300" className={box}>
        <circle cx="40" cy="160" r="9" fill="#17202d" />
        {Array.from({ length: 9 }, (_, i) => {
          const end = 50 + i * 25;
          return <path key={i} d={`M40 160 C 120 160, 160 ${end}, 270 ${end}`} fill="none" stroke={i === 2 ? "#12937a" : i === 6 ? "#c2614c" : "#83c9b6"} strokeOpacity={i === 2 || i === 6 ? 1 : 0.45} strokeWidth={i === 2 || i === 6 ? 3 : 1.6} className="draw" style={{ ["--len" as string]: 280, animationDelay: `${i * 0.18}s` }} />;
        })}
        <circle cx="270" cy="100" r="6" fill="#12937a" />
        <circle cx="270" cy="200" r="6" fill="#c2614c" />
      </svg>
    );
  if (stage === "mapping")
    return (
      <svg viewBox="0 0 300 300" className={box}>
        <path d="M30 250 C 90 240, 80 180, 140 170 S 200 100, 270 60" fill="none" stroke="#dceaf5" strokeWidth="16" strokeLinecap="round" />
        <path d="M30 250 C 90 240, 80 180, 140 170 S 200 100, 270 60" fill="none" stroke="#12937a" strokeWidth="4" strokeLinecap="round" className="draw" style={{ ["--len" as string]: 330 }} />
        {[
          [30, 250],
          [100, 205],
          [140, 170],
          [205, 118],
          [270, 60],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i === 4 ? 12 : 8} fill={i === 4 ? "#ffc58f" : "#fff"} stroke="#12937a" strokeWidth="3" className="fade-in" style={{ animationDelay: `${i * 0.4}s` }} />
        ))}
      </svg>
    );
  // done
  return (
    <div className={box}>
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return <span key={i} className="burst" style={{ ["--dx" as string]: `${Math.cos(a) * 130}px`, ["--dy" as string]: `${Math.sin(a) * 130}px`, background: ["#83c9b6", "#ffc58f", "#12937a", "#e9e7f6"][i % 4] }} />;
      })}
      <div className="unlock absolute inset-[22%] flex items-center justify-center rounded-full bg-teal-50">
        <GuideOrb size={96} />
      </div>
    </div>
  );
}

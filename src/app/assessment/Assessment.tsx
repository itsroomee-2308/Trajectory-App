"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CHAPTERS, DEFAULT_ANSWERS, SKIP, STATES, answerIds, isAnswered, visibleQuestions, type Answers, type Chapter, type NumberField, type Question } from "@/lib/questions";
import { REQUIRED_IDS } from "@/lib/clean-answers";
import { AlreadyUsedError, checkEligibility, loadDraft, saveDraft, savedJob, startReport } from "@/lib/submit";
import { usedLocally, markUsedLocally } from "@/lib/identity";
import AlreadyUsed from "@/components/AlreadyUsed";
import { CHAPTER_TINT, ChapterArt, ChapterIcon, Guide, GuideOrb } from "@/components/journey/Art";
import { inr } from "@/lib/engine/util";

type View =
  | { k: "loading" }
  | { k: "used" }
  | { k: "welcome" }
  | { k: "intro"; c: number }
  | { k: "q"; c: number; i: number; fromReview?: boolean }
  | { k: "done"; c: number }
  | { k: "review" }
  | { k: "reveal" };

const empty = (v: unknown) => v === undefined || v === "" || v === SKIP || (Array.isArray(v) && v.length === 0);
const chapterQs = (answers: Answers, c: number) => visibleQuestions(answers).filter((q) => q.chapter === CHAPTERS[c].id);
const isSkipped = (q: Question, a: Answers, skipped: string[]) => skipped.includes(q.id) && !isAnswered(q, a);

/** A short, honest line after a sensitive answer — never "you're doing amazing". */
function encouragement(q: Question, a: Answers): string | null {
  const v = a[q.id];
  switch (q.id) {
    case "A10":
      if (Array.isArray(v) && v.includes("loss")) return "We're sorry. A loss changes everything else for a while — we'll keep that in mind.";
      if (Array.isArray(v) && v.length >= 3) return "That's a lot of change for one year. It's worth knowing, because change in one place spills into others.";
      return null;
    case "C08":
      return v === "stuck" ? "Feeling stuck is one of the most common things people tell us. It's also one of the most fixable." : null;
    case "C28":
      return ["6-12m", "1-2y", "2y+"].includes(String(v)) ? "Gaps happen. What matters most is the next few months — that's what we'll map." : null;
    case "M19":
      return ["often", "missed"].includes(String(v)) ? "Thanks for being honest. That's exactly what lets us build a realistic plan rather than a hopeful one." : null;
    case "M25":
      return Number(v) <= 2 ? "Money worry takes up a lot of headspace. We'll be clear about what's urgent and what isn't." : null;
    case "R13":
      return v === "0" ? "That's more common than people admit. We'll factor it in carefully." : null;
    case "R16":
      return ["often", "always"].includes(String(v)) ? "Thank you for saying that. Loneliness shapes health and work more than most people realise." : null;
    case "W01":
      return Number(v) <= 4 ? "Thank you for being straight about this. Your answers stay private and only shape your report." : null;
    case "W15":
      return v === "1y+" ? "A year is a long time to carry this. Your report will take it seriously." : null;
    case "H14":
      return v === "yes" ? "Got it. We won't ask for records or medicines — just enough to understand the impact." : null;
    case "F04":
      return Number(v) <= 2 ? "Good — that discomfort is useful. It's where change starts." : null;
    default:
      return null;
  }
}

/** One personal observation at the end of a chapter, from the person's own answers. */
function curiosity(ch: Chapter, a: Answers): string {
  const n = (id: string) => (typeof a[id] === "number" ? (a[id] as number) : null);
  if (ch.id === "money") {
    const inc = n("M01"), ess = n("M05"), emi = n("M17") ?? 0, disc = n("M06") ?? 0;
    if (inc && ess !== null && inc > 0) {
      const left = Math.round(((inc - ess - disc - emi) / inc) * 100);
      return left > 0 ? `Of every ₹100 you bring in, about ₹${left} is left at the end of the month. Let's see what that adds up to.` : `Right now, more goes out each month than comes in. We'll show you exactly where the pressure is.`;
    }
  }
  if (ch.id === "work" && a.C13 === "60+") return "Working 60+ hours a week touches almost every other chapter. You'll see how in your report.";
  if (ch.id === "body" && a.H08 && ["<5", "5-6"].includes(String(a.H08))) return "Short sleep shows up in mood, focus and money decisions. We'll connect those dots.";
  if (ch.id === "people" && a.R13 === "0") return "Who you can lean on matters more in a crisis than how much you have saved.";
  return ch.doneLine;
}

export default function Assessment() {
  const router = useRouter();
  const [answers, setAnswers] = useState<Answers>(DEFAULT_ANSWERS);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [doneChapters, setDoneChapters] = useState<string[]>([]);
  const [view, setView] = useState<View>({ k: "loading" });
  const [hadDraft, setHadDraft] = useState(false);
  const [jobInProgress, setJobInProgress] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  // Load: one-report rule, saved draft, report already being built.
  useEffect(() => {
    let cancelled = false;
    const d = loadDraft();
    /* eslint-disable react-hooks/set-state-in-effect -- restoring browser state on first load */
    if (d) {
      setAnswers({ ...DEFAULT_ANSWERS, ...d.answers });
      setSkipped(d.skipped ?? []);
      setDoneChapters(d.doneChapters ?? []);
      setHadDraft(Object.keys(d.answers).length > 1);
    }
    setJobInProgress(!!savedJob());
    if (usedLocally()) {
      setView({ k: "used" });
      return;
    }
    setView({ k: "welcome" });
    /* eslint-enable react-hooks/set-state-in-effect */
    checkEligibility().then((r) => {
      if (!cancelled && r.used) setView({ k: "used" });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (view.k === "loading" || view.k === "used") return;
    saveDraft({ answers, skipped, doneChapters, at: view.k === "q" ? { chapter: view.c, index: view.i } : null });
  }, [answers, skipped, doneChapters, view]);

  useEffect(() => {
    topRef.current?.scrollIntoView({ block: "start" });
  }, [view.k, view.k === "q" ? view.i : 0, "c" in view ? view.c : -1]); // eslint-disable-line react-hooks/exhaustive-deps

  const setAnswer = useCallback((ids: Record<string, Answers[string]>) => {
    setAnswers((prev) => {
      const next = { ...prev };
      for (const [k, v] of Object.entries(ids)) {
        if (v === undefined || v === "") delete next[k];
        else next[k] = v;
      }
      return next;
    });
    setSkipped((s) => s.filter((x) => !(x in ids)));
  }, []);

  // ── Navigation ──────────────────────────────────────────────────────────
  const firstUnfinishedChapter = useMemo(() => {
    const i = CHAPTERS.findIndex((c) => !doneChapters.includes(c.id));
    return i === -1 ? CHAPTERS.length : i;
  }, [doneChapters]);

  const goNext = useCallback(
    (from: { c: number; i: number; fromReview?: boolean }, latest: Answers) => {
      if (from.fromReview) return setView({ k: "review" });
      const qs = chapterQs(latest, from.c);
      if (from.i + 1 < qs.length) return setView({ k: "q", c: from.c, i: from.i + 1 });
      setDoneChapters((d) => (d.includes(CHAPTERS[from.c].id) ? d : [...d, CHAPTERS[from.c].id]));
      setView({ k: "done", c: from.c });
    },
    []
  );

  const goBack = useCallback(
    (from: { c: number; i: number; fromReview?: boolean }) => {
      setNote(null);
      if (from.fromReview) return setView({ k: "review" });
      if (from.i > 0) return setView({ k: "q", c: from.c, i: from.i - 1 });
      setView({ k: "intro", c: from.c });
    },
    []
  );

  const answerAndAdvance = (q: Question, values: Record<string, Answers[string]>, from: { c: number; i: number; fromReview?: boolean }) => {
    const latest = { ...answers, ...values };
    setAnswer(values);
    setNote(encouragement(q, latest));
    goNext(from, latest);
  };

  const skip = (q: Question, from: { c: number; i: number; fromReview?: boolean }) => {
    const ids = answerIds(q);
    setAnswers((prev) => {
      const next = { ...prev };
      for (const id of ids) delete next[id];
      if (q.kind === "location") {
        delete next.A04S;
        delete next.A04C;
      }
      return next;
    });
    setSkipped((s) => Array.from(new Set([...s, q.id])));
    setNote(null);
    goNext(from, answers);
  };

  // ── Finishing ───────────────────────────────────────────────────────────
  const allVisible = visibleQuestions(answers);
  const skippedQs = allVisible.filter((q) => !isAnswered(q, answers) && (skipped.includes(q.id) || doneChapters.includes(q.chapter)));
  const missingRequired = REQUIRED_IDS.filter((id) => empty(answers[id]));

  const bringTogether = async () => {
    setSubmitting(true);
    setSubmitError("");
    try {
      await startReport(answers);
      router.push("/generating");
    } catch (e) {
      if (e instanceof AlreadyUsedError) {
        markUsedLocally();
        setView({ k: "used" });
      } else setSubmitError((e as Error).message);
      setSubmitting(false);
    }
  };

  // ── Views ───────────────────────────────────────────────────────────────
  if (view.k === "loading") return <div className="flex-1" />;
  if (view.k === "used") return <AlreadyUsed />;

  return (
    <div ref={topRef} className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 pb-16 pt-6 sm:pt-10">
      {view.k === "welcome" && (
        <div className="fade-up">
          <JourneyMap done={doneChapters} current={hadDraft ? firstUnfinishedChapter : 0} onPick={(c) => setView({ k: "intro", c })} />
          <div className="mt-10 grid items-center gap-8 sm:grid-cols-[1.1fr_1fr]">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-700">Your Life Journey</p>
              <h1 className="mt-2 text-4xl font-extrabold leading-tight sm:text-5xl">{hadDraft ? "Welcome back." : "Eight chapters. One honest picture."}</h1>
              <p className="mt-4 text-lg leading-relaxed text-navy-700">
                {hadDraft
                  ? "Your answers are saved on this device. Pick up where you left off."
                  : "We'll walk through your world, work, money, people, mind, body, drive and future — one question at a time. Skip anything you like and come back later."}
              </p>
              <ul className="mt-6 space-y-2 text-[15px] text-navy-700">
                <li>· About 12–15 minutes, at your own pace</li>
                <li>· Rough numbers are fine. &ldquo;Not sure&rdquo; is always fine.</li>
                <li>· No exact birth date, no names, no medical records</li>
              </ul>
              {jobInProgress && (
                <a href="/generating" className="mt-6 block rounded-2xl bg-teal-50 px-4 py-3 text-[15px] font-medium text-teal-800">
                  Your report is being built. See where it&apos;s up to →
                </a>
              )}
              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  onClick={() => (firstUnfinishedChapter >= CHAPTERS.length ? setView({ k: "review" }) : setView({ k: "intro", c: hadDraft ? firstUnfinishedChapter : 0 }))}
                  className="rounded-full bg-teal-700 px-7 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-teal-800"
                >
                  {hadDraft ? "Continue my journey" : "Begin"}
                </button>
              </div>
            </div>
            <div className="relative hidden sm:block">
              <ChapterArt id="world" className="w-full drop-shadow-sm" />
            </div>
          </div>
        </div>
      )}

      {view.k === "intro" && (
        <ChapterIntro
          key={view.c}
          c={view.c}
          answers={answers}
          done={doneChapters}
          onStart={() => setView({ k: "q", c: view.c, i: 0 })}
          onPick={(c) => setView({ k: "intro", c })}
          onBack={() => (view.c === 0 ? setView({ k: "welcome" }) : setView({ k: "intro", c: view.c - 1 }))}
        />
      )}

      {view.k === "q" &&
        (() => {
          const qs = chapterQs(answers, view.c);
          const q = qs[Math.min(view.i, qs.length - 1)];
          if (!q) return null;
          const ch = CHAPTERS[view.c];
          return (
            <div className="flex flex-1 flex-col">
              <QuestionHeader c={view.c} qs={qs} index={view.i} answers={answers} skipped={skipped} done={doneChapters} onPick={(c) => setView({ k: "intro", c })} />
              <div key={q.id} className="fade-up mt-6 flex flex-1 flex-col">
                {note && view.i > 0 && (
                  <div className="mb-5">
                    <Guide tone="warm">{note}</Guide>
                  </div>
                )}
                <QuestionScreen
                  q={q}
                  answers={answers}
                  tint={CHAPTER_TINT[ch.id].ink}
                  onAnswer={(vals) => answerAndAdvance(q, vals, view)}
                  onSkip={() => skip(q, view)}
                  onBack={() => goBack(view)}
                  required={REQUIRED_IDS.some((id) => answerIds(q).includes(id) || (q.kind === "location" && id === "A04S"))}
                />
              </div>
            </div>
          );
        })()}

      {view.k === "done" && (
        <ChapterDone
          key={view.c}
          c={view.c}
          answers={answers}
          done={doneChapters}
          onNext={() => (view.c + 1 < CHAPTERS.length ? setView({ k: "intro", c: view.c + 1 }) : setView({ k: "review" }))}
          onPick={(c) => setView({ k: "intro", c })}
        />
      )}

      {view.k === "review" && (
        <div className="fade-up">
          <JourneyMap done={doneChapters} current={CHAPTERS.length} onPick={(c) => setView({ k: "intro", c })} />
          <div className="mt-10">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-700">Before we bring it together</p>
            {skippedQs.length === 0 ? (
              <h1 className="mt-2 text-3xl font-extrabold">You answered everything. Thank you.</h1>
            ) : (
              <>
                <h1 className="mt-2 text-3xl font-extrabold">You left {skippedQs.length === 1 ? "one question" : `${skippedQs.length} questions`} for later.</h1>
                <p className="mt-3 text-[17px] leading-relaxed text-navy-700">
                  That&apos;s completely fine — skipped questions never count against you. Answering a few sharpens the parts of your report they touch.
                </p>
                <ul className="mt-6 divide-y divide-navy/5 overflow-hidden rounded-2xl bg-white">
                  {skippedQs.map((q) => {
                    const c = CHAPTERS.findIndex((x) => x.id === q.chapter);
                    const i = chapterQs(answers, c).findIndex((x) => x.id === q.id);
                    const req = REQUIRED_IDS.some((id) => answerIds(q).includes(id) || (q.kind === "location" && id === "A04S"));
                    return (
                      <li key={q.id} className="flex items-center gap-3 px-4 py-3">
                        <span className="text-navy-500">
                          <ChapterIcon id={q.chapter} size={18} />
                        </span>
                        <span className="flex-1 text-[15px]">
                          {q.prompt}
                          {req && <span className="ml-2 rounded-full bg-amber-soft px-2 py-0.5 text-xs font-semibold text-amber-700">needed</span>}
                        </span>
                        <button onClick={() => setView({ k: "q", c, i, fromReview: true })} className="rounded-full px-3 py-1.5 text-sm font-semibold text-teal-700 hover:bg-teal-50">
                          Answer
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
            {missingRequired.length > 0 && (
              <p className="mt-4 rounded-xl bg-amber-soft px-4 py-3 text-[15px] text-amber-700">
                We need your age, where you live and your work situation to build anything meaningful. Everything else is optional.
              </p>
            )}
            <button
              disabled={missingRequired.length > 0}
              onClick={() => setView({ k: "reveal" })}
              className="mt-8 rounded-full bg-teal-700 px-7 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {skippedQs.length ? "Continue without them" : "Continue"}
            </button>
          </div>
        </div>
      )}

      {view.k === "reveal" && <Reveal onGo={bringTogether} busy={submitting} error={submitError} onBack={() => setView({ k: "review" })} />}
    </div>
  );
}

// ── Journey map ─────────────────────────────────────────────────────────────
function JourneyMap({ done, current, onPick, compact = false }: { done: string[]; current: number; onPick: (c: number) => void; compact?: boolean }) {
  return (
    <nav aria-label="Your journey" className="relative">
      <div className={`absolute left-[6%] right-[6%] ${compact ? "top-[13px]" : "top-[21px]"} h-[3px] rounded-full bg-navy/10`} />
      <div
        className={`absolute left-[6%] ${compact ? "top-[13px]" : "top-[21px]"} h-[3px] rounded-full bg-teal-600 transition-all duration-700`}
        style={{ width: `${(Math.min(done.length, CHAPTERS.length - 1) / (CHAPTERS.length - 1)) * 88}%` }}
      />
      <ol className="relative grid grid-cols-8">
        {CHAPTERS.map((c, i) => {
          const isDone = done.includes(c.id);
          const isCurrent = i === current;
          const open = isDone || i <= current;
          const size = compact ? 28 : 44;
          return (
            <li key={c.id} className="flex flex-col items-center">
              <button
                disabled={!open}
                onClick={() => onPick(i)}
                aria-label={`${c.name}${isDone ? " (complete)" : isCurrent ? " (current)" : open ? "" : " (locked)"}`}
                className={`flex items-center justify-center rounded-full border-2 transition ${
                  isDone ? "unlock border-teal-600 bg-teal-600 text-white" : isCurrent ? "guide-pulse border-teal-600 bg-white text-teal-700" : open ? "border-navy/15 bg-white text-navy-500" : "border-navy/10 bg-ivory text-navy-300"
                }`}
                style={{ width: size, height: size }}
              >
                <ChapterIcon id={c.id} size={compact ? 15 : 20} />
              </button>
              {!compact && <span className={`mt-2 hidden text-center text-[11px] font-semibold leading-tight sm:block ${isCurrent ? "text-navy" : "text-navy-500"}`}>{c.name}</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

// ── Chapter intro ───────────────────────────────────────────────────────────
function ChapterIntro({ c, answers, done, onStart, onPick, onBack }: { c: number; answers: Answers; done: string[]; onStart: () => void; onPick: (c: number) => void; onBack: () => void }) {
  const ch = CHAPTERS[c];
  const n = chapterQs(answers, c).length;
  const first = answers.A01 && typeof answers.A01 === "string" ? answers.A01 : "";
  const guideLine =
    c === 0
      ? "Hi, I'm your Roomee Guide. I'll keep you company through all eight chapters. Answer what you can — skip what you'd rather not."
      : c === 2
        ? `${first ? first + ", rough" : "Rough"} numbers are perfect. The money screen groups a few amounts together so you can see them side by side.`
        : c === 4
          ? "This chapter is about how you've really been feeling. Your answers stay private."
          : c === 7
            ? "Last chapter. This is where your roadmap gets its direction."
            : null;
  return (
    <div className="fade-up">
      <JourneyMap done={done} current={c} onPick={onPick} />
      <div className="mt-10 grid items-center gap-8 sm:grid-cols-[1fr_1.05fr]">
        <ChapterArt id={ch.id} className="w-full" />
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em]" style={{ color: CHAPTER_TINT[ch.id].ink }}>
            Chapter {ch.number}
          </p>
          <h1 className="mt-1 text-4xl font-extrabold">{ch.name}</h1>
          <p className="mt-3 text-lg leading-relaxed text-navy-700">{ch.intro}</p>
          <p className="mt-3 text-sm text-navy-500">
            About {n} questions · {Math.max(1, Math.round(n * 0.15))}–{Math.max(2, Math.round(n * 0.22))} min
          </p>
          {guideLine && (
            <div className="mt-5">
              <Guide>{guideLine}</Guide>
            </div>
          )}
          <div className="mt-7 flex items-center gap-3">
            <button onClick={onStart} className="rounded-full bg-teal-700 px-7 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-teal-800">
              {done.includes(ch.id) ? "Review this chapter" : "Start chapter"}
            </button>
            <button onClick={onBack} className="rounded-full px-4 py-3 text-[15px] font-medium text-navy-500 hover:text-navy">
              Back
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Header during questions ─────────────────────────────────────────────────
function QuestionHeader({ c, qs, index, answers, skipped, done, onPick }: { c: number; qs: Question[]; index: number; answers: Answers; skipped: string[]; done: string[]; onPick: (c: number) => void }) {
  const ch = CHAPTERS[c];
  return (
    <div>
      <JourneyMap done={done} current={c} onPick={onPick} compact />
      <div className="mt-5 flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-full" style={{ background: CHAPTER_TINT[ch.id].bg, color: CHAPTER_TINT[ch.id].ink }}>
          <ChapterIcon id={ch.id} size={18} />
        </span>
        <div className="flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-navy-500">Chapter {ch.number}</p>
          <p className="font-display text-[15px] font-bold">{ch.name}</p>
        </div>
      </div>
      {/* Steps in this chapter: answered, skipped (hollow — never red), current */}
      <div className="mt-4 flex gap-1.5" aria-hidden="true">
        {qs.map((q, i) => (
          <span
            key={q.id}
            className="h-1.5 flex-1 rounded-full transition-all duration-500"
            style={{
              background: i === index ? CHAPTER_TINT[ch.id].ink : isAnswered(q, answers) ? CHAPTER_TINT[ch.id].ink + "66" : "transparent",
              boxShadow: isSkipped(q, answers, skipped) || (!isAnswered(q, answers) && i !== index) ? "inset 0 0 0 1px rgba(23,32,45,.15)" : undefined,
            }}
          />
        ))}
      </div>
    </div>
  );
}

// ── One question ────────────────────────────────────────────────────────────
function QuestionScreen({
  q,
  answers,
  tint,
  onAnswer,
  onSkip,
  onBack,
  required,
}: {
  q: Question;
  answers: Answers;
  tint: string;
  onAnswer: (vals: Record<string, Answers[string]>) => void;
  onSkip: () => void;
  onBack: () => void;
  required: boolean;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const choose = (vals: Record<string, Answers[string]>, flash?: string) => {
    if (flash) setPicked(flash);
    setTimeout(() => onAnswer(vals), flash ? 320 : 0);
  };

  const footer = (cont?: { label?: string; disabled?: boolean; onClick: () => void }) => (
    <div className="mt-auto flex items-center gap-2 pt-10">
      <button onClick={onBack} className="rounded-full px-4 py-3 text-[15px] font-medium text-navy-500 hover:bg-white hover:text-navy">
        ← Back
      </button>
      <div className="flex-1" />
      <button onClick={onSkip} className="rounded-full px-4 py-3 text-[15px] font-medium text-navy-500 hover:bg-white hover:text-navy">
        {required ? "Answer later" : "Skip for now"}
      </button>
      {cont && (
        <button
          onClick={cont.onClick}
          disabled={cont.disabled}
          className="rounded-full bg-teal-700 px-6 py-3 text-[15px] font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-35"
        >
          {cont.label ?? "Continue"}
        </button>
      )}
    </div>
  );

  const title = (
    <div>
      <h2 className="text-[26px] font-extrabold leading-snug sm:text-3xl">{q.prompt}</h2>
      {q.help && <p className="mt-2 text-[15px] leading-relaxed text-navy-500">{q.help}</p>}
    </div>
  );

  if (q.kind === "single") {
    const current = answers[q.id];
    return (
      <>
        {title}
        <div className={`mt-6 grid gap-2.5 ${q.options.length > 5 ? "sm:grid-cols-2" : ""}`} role="radiogroup">
          {q.options.map((o) => {
            const on = picked === o.value || (!picked && current === o.value);
            return (
              <button
                key={o.value}
                role="radio"
                aria-checked={on}
                onClick={() => choose({ [q.id]: o.value }, o.value)}
                className={`group flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left text-[16px] transition ${on ? "pop border-transparent text-white" : "border-transparent bg-white hover:border-navy/10"}`}
                style={on ? { background: tint } : undefined}
              >
                <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${on ? "border-white" : "border-navy/20"}`}>{on && <span className="h-2 w-2 rounded-full bg-white" />}</span>
                {o.label}
              </button>
            );
          })}
        </div>
        {footer()}
      </>
    );
  }

  if (q.kind === "multi") return <MultiQ q={q} answers={answers} tint={tint} title={title} footer={footer} onAnswer={onAnswer} />;

  if (q.kind === "scale") {
    const current = Number(answers[q.id]);
    const steps = Array.from({ length: q.steps }, (_, i) => i + 1);
    return (
      <>
        {title}
        <div className="mt-8">
          <div className={`grid gap-2 ${q.steps === 10 ? "grid-cols-5 sm:grid-cols-10" : "grid-cols-5"}`} role="radiogroup">
            {steps.map((n) => {
              const on = picked === String(n) || (!picked && current === n);
              return (
                <button
                  key={n}
                  role="radio"
                  aria-checked={on}
                  aria-label={`${n}${n === 1 ? ` — ${q.low}` : n === q.steps ? ` — ${q.high}` : ""}`}
                  onClick={() => choose({ [q.id]: n }, String(n))}
                  className={`h-14 rounded-2xl text-lg font-bold transition ${on ? "pop text-white" : "bg-white text-navy-700 hover:bg-teal-50"}`}
                  style={on ? { background: tint } : undefined}
                >
                  {n}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex justify-between text-sm text-navy-500">
            <span>{q.low}</span>
            <span className="text-right">{q.high}</span>
          </div>
        </div>
        {footer()}
      </>
    );
  }

  if (q.kind === "number") return <NumbersQ fields={[q.field]} answers={answers} title={title} footer={footer} onAnswer={onAnswer} />;
  if (q.kind === "numbers") return <NumbersQ fields={q.fields} answers={answers} title={title} footer={footer} onAnswer={onAnswer} snapshot />;
  if (q.kind === "location") return <LocationQ answers={answers} title={title} footer={footer} onAnswer={onAnswer} />;
  return <TextQ q={q} answers={answers} title={title} footer={footer} onAnswer={onAnswer} />;
}

type FooterFn = (cont?: { label?: string; disabled?: boolean; onClick: () => void }) => React.ReactNode;

function MultiQ({ q, answers, tint, title, footer, onAnswer }: { q: Extract<Question, { kind: "multi" }>; answers: Answers; tint: string; title: React.ReactNode; footer: FooterFn; onAnswer: (v: Record<string, Answers[string]>) => void }) {
  const [sel, setSel] = useState<string[]>(Array.isArray(answers[q.id]) ? (answers[q.id] as string[]) : []);
  const max = q.max ?? q.options.length;
  const toggle = (v: string) => {
    setSel((s) => {
      if (s.includes(v)) return s.filter((x) => x !== v);
      if (q.exclusive?.includes(v)) return [v];
      const base = s.filter((x) => !q.exclusive?.includes(x));
      return base.length >= max ? base : [...base, v];
    });
  };
  return (
    <>
      {title}
      {q.max && <p className="mt-1 text-sm text-navy-500">{sel.length}/{q.max} chosen</p>}
      <div className="mt-6 flex flex-wrap gap-2.5">
        {q.options.map((o) => {
          const on = sel.includes(o.value);
          const full = !on && sel.filter((x) => !q.exclusive?.includes(x)).length >= max && !q.exclusive?.includes(o.value);
          return (
            <button
              key={o.value}
              aria-pressed={on}
              onClick={() => toggle(o.value)}
              disabled={full}
              className={`rounded-full border-2 px-4 py-2.5 text-[15px] transition ${on ? "pop border-transparent text-white" : "border-transparent bg-white hover:border-navy/10 disabled:opacity-40"}`}
              style={on ? { background: tint } : undefined}
            >
              {on ? "✓ " : ""}
              {o.label}
            </button>
          );
        })}
      </div>
      {footer({ disabled: !sel.length, onClick: () => onAnswer({ [q.id]: sel }) })}
    </>
  );
}

function amountWords(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "";
  return inr(n).replace("₹", "₹ ");
}

function NumbersQ({ fields, answers, title, footer, onAnswer, snapshot = false }: { fields: NumberField[]; answers: Answers; title: React.ReactNode; footer: FooterFn; onAnswer: (v: Record<string, Answers[string]>) => void; snapshot?: boolean }) {
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(fields.map((f) => [f.id, typeof answers[f.id] === "number" ? String(answers[f.id]) : ""])));
  const [confirmed, setConfirmed] = useState(false);
  const num = (id: string) => (vals[id] === "" ? null : Number(vals[id]));
  const bad = fields.filter((f) => vals[f.id] !== "" && (!Number.isFinite(num(f.id)!) || num(f.id)! < f.min || num(f.id)! > f.max));
  const filled = fields.filter((f) => vals[f.id] !== "");
  // Non-blocking sense check from the spec: expenses above income.
  const inc = num("M01"), ess = num("M05"), disc = num("M06") ?? 0;
  const overspend = snapshot && inc !== null && ess !== null && ess + disc > inc;
  const submit = () => {
    if (overspend && !confirmed) {
      setConfirmed(true);
      return;
    }
    onAnswer(Object.fromEntries(fields.map((f) => [f.id, vals[f.id] === "" ? undefined : Number(vals[f.id])])));
  };
  return (
    <>
      {title}
      <div className={`mt-6 ${snapshot ? "rounded-3xl bg-white p-5 sm:p-6" : ""}`}>
        {snapshot && <p className="mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-amber-700">Monthly snapshot</p>}
        <div className="space-y-5">
          {fields.map((f) => (
            <label key={f.id} className="block">
              {(snapshot || fields.length > 1) && <span className="block text-[15px] font-medium text-navy">{f.label}</span>}
              <div className={`mt-1.5 flex items-center rounded-2xl border-2 bg-white px-4 transition focus-within:border-teal-600 ${bad.includes(f) ? "border-red-700/40" : "border-navy/10"}`}>
                {f.unit === "₹" && <span className="mr-2 text-lg text-navy-500">₹</span>}
                <input
                  inputMode="numeric"
                  value={vals[f.id] ? Number(vals[f.id]).toLocaleString("en-IN") : ""}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/[^\d]/g, "").slice(0, 11);
                    setVals((v) => ({ ...v, [f.id]: raw }));
                    setConfirmed(false);
                  }}
                  onKeyDown={(e) => e.key === "Enter" && submit()}
                  placeholder={f.placeholder}
                  className="h-14 w-full bg-transparent text-xl font-semibold outline-none placeholder:font-normal placeholder:text-navy-300"
                  aria-label={f.label}
                />
                {f.unit === "years" && <span className="ml-2 text-navy-500">years</span>}
              </div>
              <span className="mt-1 block h-5 text-sm text-navy-500">
                {bad.includes(f) ? `Please enter a number between ${f.min.toLocaleString("en-IN")} and ${f.max.toLocaleString("en-IN")}.` : f.unit === "₹" && num(f.id) ? amountWords(num(f.id)!) : f.optional ? "Optional" : ""}
              </span>
            </label>
          ))}
        </div>
        {overspend && (
          <div className="mt-2 rounded-2xl bg-amber-soft px-4 py-3 text-[15px] text-amber-700">
            Your monthly expenses exceed your income. Is this correct? {confirmed ? "Tap continue again if it is — that's useful to know." : ""}
          </div>
        )}
      </div>
      {footer({ disabled: !filled.length || bad.length > 0, label: overspend && !confirmed ? "Continue" : overspend ? "Yes, that's right" : "Continue", onClick: submit })}
    </>
  );
}

function LocationQ({ answers, title, footer, onAnswer }: { answers: Answers; title: React.ReactNode; footer: FooterFn; onAnswer: (v: Record<string, Answers[string]>) => void }) {
  const [state, setState] = useState(typeof answers.A04S === "string" ? answers.A04S : "");
  const [city, setCity] = useState(typeof answers.A04C === "string" ? answers.A04C : "");
  return (
    <>
      {title}
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-[15px] font-medium">State or union territory</span>
          <select value={state} onChange={(e) => setState(e.target.value)} className="mt-1.5 h-14 w-full rounded-2xl border-2 border-navy/10 bg-white px-4 text-[16px] outline-none focus:border-teal-600">
            <option value="">Choose…</option>
            {STATES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="text-[15px] font-medium">City or town</span>
          <input value={city} onChange={(e) => setCity(e.target.value.slice(0, 60))} placeholder="e.g. Jaipur" className="mt-1.5 h-14 w-full rounded-2xl border-2 border-navy/10 bg-white px-4 text-[16px] outline-none focus:border-teal-600" />
        </label>
      </div>
      {footer({ disabled: !state, onClick: () => onAnswer({ A04S: state, A04C: city.trim() || undefined }) })}
    </>
  );
}

function TextQ({ q, answers, title, footer, onAnswer }: { q: Extract<Question, { kind: "text" }>; answers: Answers; title: React.ReactNode; footer: FooterFn; onAnswer: (v: Record<string, Answers[string]>) => void }) {
  const [text, setText] = useState(typeof answers[q.id] === "string" ? (answers[q.id] as string) : "");
  const Field = q.long ? "textarea" : "input";
  return (
    <>
      {title}
      <Field
        value={text}
        onChange={(e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => setText(e.target.value.slice(0, q.maxLength))}
        onKeyDown={(e: React.KeyboardEvent) => !q.long && e.key === "Enter" && text.trim() && onAnswer({ [q.id]: text.trim() })}
        placeholder={q.placeholder}
        rows={q.long ? 5 : undefined}
        className={`mt-6 w-full rounded-2xl border-2 border-navy/10 bg-white px-4 text-[17px] outline-none focus:border-teal-600 ${q.long ? "py-3 leading-relaxed" : "h-14"}`}
      />
      {q.long && <p className="mt-1 text-right text-sm text-navy-300">{text.length}/{q.maxLength}</p>}
      {footer({ disabled: !text.trim(), onClick: () => onAnswer({ [q.id]: text.trim() }) })}
    </>
  );
}

// ── Chapter complete ────────────────────────────────────────────────────────
function ChapterDone({ c, answers, done, onNext, onPick }: { c: number; answers: Answers; done: string[]; onNext: () => void; onPick: (c: number) => void }) {
  const ch = CHAPTERS[c];
  const t = CHAPTER_TINT[ch.id];
  const next = CHAPTERS[c + 1];
  const dots = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2;
    return { dx: `${Math.cos(a) * 90}px`, dy: `${Math.sin(a) * 90}px`, color: ["#83c9b6", "#ffc58f", t.ink, "#e9e7f6"][i % 4], delay: `${(i % 4) * 60}ms` };
  });
  return (
    <div className="fade-up">
      <JourneyMap done={done} current={c + 1} onPick={onPick} />
      <div className="mx-auto mt-12 max-w-lg text-center">
        <div className="relative mx-auto h-36 w-36">
          {dots.map((d, i) => (
            <span key={i} className="burst" style={{ ["--dx" as string]: d.dx, ["--dy" as string]: d.dy, background: d.color, animationDelay: d.delay }} />
          ))}
          <div className="unlock absolute inset-0 flex flex-col items-center justify-center rounded-full" style={{ background: t.bg, color: t.ink }}>
            <ChapterIcon id={ch.id} size={40} />
          </div>
        </div>
        <p className="mt-6 text-sm font-semibold uppercase tracking-[0.14em]" style={{ color: t.ink }}>
          Badge earned · {ch.badge.name}
        </p>
        <h1 className="mt-2 text-3xl font-extrabold">{ch.name} — complete</h1>
        <div className="mx-auto mt-6 max-w-md text-left">
          <Guide tone="warm">{curiosity(ch, answers)}</Guide>
        </div>
        <button onClick={onNext} className="mt-8 rounded-full bg-teal-700 px-7 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-teal-800">
          {next ? `On to ${next.name}` : "See the full picture"}
        </button>
      </div>
    </div>
  );
}

// ── Final reveal ────────────────────────────────────────────────────────────
function Reveal({ onGo, busy, error, onBack }: { onGo: () => void; busy: boolean; error: string; onBack: () => void }) {
  const pts = CHAPTERS.map((c, i) => {
    const a = (i / CHAPTERS.length) * Math.PI * 2 - Math.PI / 2;
    return { c, x: 150 + Math.cos(a) * 110, y: 150 + Math.sin(a) * 110 };
  });
  return (
    <div className="fade-in flex flex-1 flex-col items-center justify-center py-8 text-center">
      <svg viewBox="0 0 300 300" className="w-64 sm:w-72" aria-hidden="true">
        {pts.map((p, i) =>
          pts.slice(i + 1).map((q, j) => (
            <line key={`${i}-${j}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#12937a" strokeOpacity=".18" strokeWidth="1.2" className="draw" style={{ ["--len" as string]: 260, animationDelay: `${(i + j) * 90}ms` }} />
          ))
        )}
        {pts.map((p) => (
          <g key={p.c.id}>
            <circle cx={p.x} cy={p.y} r="20" fill={CHAPTER_TINT[p.c.id].bg} />
            <g transform={`translate(${p.x - 10} ${p.y - 10})`} color={CHAPTER_TINT[p.c.id].ink}>
              <ChapterIcon id={p.c.id} size={20} />
            </g>
          </g>
        ))}
        <g transform="translate(130 130)">
          <foreignObject width="40" height="40">
            <GuideOrb size={40} pulse />
          </foreignObject>
        </g>
      </svg>
      <h1 className="mt-8 max-w-xl text-3xl font-extrabold leading-tight sm:text-4xl">Your answers have painted a picture. Let&apos;s bring it together.</h1>
      <p className="mt-4 max-w-md text-[17px] leading-relaxed text-navy-700">Roomee will connect all eight chapters, run thousands of possible futures, and map your next chapter. It takes a few minutes — you can leave and come back.</p>
      {error && <p className="mt-5 max-w-md rounded-2xl bg-red-soft px-4 py-3 text-[15px] text-red-700">{error}</p>}
      <div className="mt-8 flex items-center gap-3">
        <button onClick={onBack} disabled={busy} className="rounded-full px-4 py-3 text-[15px] font-medium text-navy-500 hover:text-navy">
          Back
        </button>
        <button onClick={onGo} disabled={busy} className="rounded-full bg-teal-700 px-8 py-4 text-base font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-60">
          {busy ? "Starting…" : "Bring it together"}
        </button>
      </div>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { SECTIONS, type Answers, type Question } from "@/lib/questions";
import { DRAFT_KEY, checkEligibility } from "@/lib/submit";
import { usedLocally } from "@/lib/identity";
import AlreadyUsed from "@/components/AlreadyUsed";
import BuildingReport from "@/components/BuildingReport";

function isEmpty(v: unknown) {
  return v === undefined || v === "" || (Array.isArray(v) && v.length === 0);
}

export default function Assessment() {
  const [answers, setAnswers] = useState<Answers>({});
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [alreadyUsed, setAlreadyUsed] = useState(false);

  // One report per person: check this browser first, then the server.
  useEffect(() => {
    let cancelled = false;
    if (usedLocally()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAlreadyUsed(true);
      return;
    }
    checkEligibility().then((r) => {
      if (!cancelled && r.used) setAlreadyUsed(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      // Restoring a saved draft from the browser on first load.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setAnswers(JSON.parse(raw));
      // "Try the AI report again" from the report page lands here with ?build=1
      if (raw && new URLSearchParams(window.location.search).get("build") === "1") {
        window.history.replaceState(null, "", "/assessment");
        setStep(SECTIONS.length - 1);
        setSubmitting(true);
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(answers));
    } catch {}
  }, [answers]);

  const onBuildError = useCallback((message: string) => {
    setServerError(message);
    setSubmitting(false);
  }, []);

  const section = SECTIONS[step];
  const progress = useMemo(() => Math.round(((step + 1) / SECTIONS.length) * 100), [step]);

  const set = (id: string, v: Answers[string]) => setAnswers((a) => ({ ...a, [id]: v }));

  function validateStep(): string[] {
    return section.questions.filter((q) => !q.optional && isEmpty(answers[q.id])).map((q) => q.id);
  }

  async function next() {
    const missing = validateStep();
    setErrors(missing);
    if (missing.length) {
      document.getElementById(`q-${missing[0]}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (step < SECTIONS.length - 1) {
      setStep(step + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setServerError("");
    setSubmitting(true);
  }

  const onAlreadyUsed = useCallback(() => {
    setSubmitting(false);
    setAlreadyUsed(true);
  }, []);

  if (alreadyUsed) return <AlreadyUsed />;
  if (submitting) return <BuildingReport answers={answers} onError={onBuildError} onAlreadyUsed={onAlreadyUsed} />;

  return (
    <div className="mx-auto w-full max-w-2xl px-5 pb-24 pt-8">
      <div className="mb-8">
        <div className="flex items-center justify-between text-sm text-navy-500">
          <span>
            Step {step + 1} of {SECTIONS.length}
          </span>
          <span>{progress}%</span>
        </div>
        <div className="mt-2 h-2 rounded-full bg-mint" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-2 rounded-full bg-teal-600 transition-all" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <h1 className="text-3xl font-extrabold">{section.title}</h1>
      <p className="mt-2 text-navy-500">{section.intro}</p>
      {step === 0 && (
        <p className="mt-4 rounded-2xl bg-sky/70 px-4 py-3 text-sm text-navy-700">
          No sign-up. Your answers stay in your browser and are sent only to build your report — we don&apos;t store them. Roomee v1 is built on Indian data, so it works best if you live in India.
        </p>
      )}

      <div className="mt-8 grid gap-6">
        {section.questions.map((q) => (
          <Field key={q.id} q={q} value={answers[q.id]} onChange={(v) => set(q.id, v)} error={errors.includes(q.id)} />
        ))}
      </div>

      {serverError && <p className="mt-6 rounded-2xl bg-red-soft px-4 py-3 text-sm text-red-700">{serverError}</p>}

      <div className="mt-10 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            setErrors([]);
            setStep(Math.max(0, step - 1));
            window.scrollTo({ top: 0 });
          }}
          disabled={step === 0}
          className="rounded-full border border-navy/15 bg-white px-5 py-3 font-semibold disabled:opacity-40"
        >
          Back
        </button>
        <button type="button" onClick={next} className="rounded-full bg-teal-700 px-6 py-3 font-semibold text-white hover:bg-teal-800">
          {step === SECTIONS.length - 1 ? "See my forecast" : "Continue"}
        </button>
      </div>
      {errors.length > 0 && <p className="mt-3 text-right text-sm text-red-700">Please answer the highlighted questions.</p>}
    </div>
  );
}

function Field({ q, value, onChange, error }: { q: Question; value: Answers[string]; onChange: (v: Answers[string]) => void; error: boolean }) {
  const wrap = `rounded-3xl border bg-white p-5 ${error ? "border-red-700/60 ring-2 ring-red-soft" : "border-navy/5"}`;
  const labelEl = (
    <span className="block font-semibold">
      {q.label} {q.optional && <span className="font-normal text-navy-300">(optional)</span>}
    </span>
  );
  const help = q.help && <span className="mt-1 block text-sm text-navy-500">{q.help}</span>;

  if (q.kind === "number") {
    return (
      <label id={`q-${q.id}`} className={wrap}>
        {labelEl}
        {help}
        <div className="mt-3 flex items-center gap-2">
          {q.unit === "₹" && <span className="text-lg text-navy-500">₹</span>}
          <input
            type="number"
            inputMode="decimal"
            min={q.min}
            max={q.max}
            step="any"
            placeholder={q.placeholder}
            value={value === undefined ? "" : String(value)}
            onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
            className="w-full rounded-xl border border-navy/10 bg-ivory px-4 py-3 text-lg outline-none focus:border-teal-600"
          />
          {q.unit && q.unit !== "₹" && <span className="text-navy-500">{q.unit}</span>}
        </div>
        {q.unit === "₹" && typeof value === "number" && value >= 1000 && <span className="mt-1 block text-sm text-navy-500">₹{value.toLocaleString("en-IN")}</span>}
      </label>
    );
  }
  if (q.kind === "text") {
    const common = {
      placeholder: q.placeholder,
      maxLength: q.maxLength,
      value: (value as string) ?? "",
      className: "mt-3 w-full rounded-xl border border-navy/10 bg-ivory px-4 py-3 outline-none focus:border-teal-600",
    };
    return (
      <label id={`q-${q.id}`} className={wrap}>
        {labelEl}
        {help}
        {q.long ? <textarea rows={4} {...common} onChange={(e) => onChange(e.target.value)} /> : <input type="text" {...common} onChange={(e) => onChange(e.target.value)} />}
      </label>
    );
  }
  if (q.kind === "scale") {
    const steps = Array.from({ length: q.steps }, (_, i) => i + 1);
    return (
      <fieldset id={`q-${q.id}`} className={wrap}>
        <legend className="sr-only">{q.label}</legend>
        {labelEl}
        <div className={`mt-4 grid gap-2 ${q.steps === 10 ? "grid-cols-5 sm:grid-cols-10" : "grid-cols-5"}`}>
          {steps.map((s) => (
            <button
              type="button"
              key={s}
              aria-pressed={value === s}
              onClick={() => onChange(s)}
              className={`rounded-xl border py-3 font-semibold transition ${value === s ? "border-teal-700 bg-teal-700 text-white" : "border-navy/10 bg-ivory hover:border-teal-600"}`}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-xs text-navy-500">
          <span>{q.low}</span>
          <span>{q.high}</span>
        </div>
      </fieldset>
    );
  }
  // select / multi
  const multi = q.kind === "multi";
  const selected = multi ? ((value as string[]) ?? []) : [];
  return (
    <fieldset id={`q-${q.id}`} className={wrap}>
      <legend className="sr-only">{q.label}</legend>
      {labelEl}
      {help}
      <div className="mt-3 flex flex-wrap gap-2">
        {q.options.map((o) => {
          const on = multi ? selected.includes(o.value) : value === o.value;
          return (
            <button
              type="button"
              key={o.value}
              aria-pressed={on}
              onClick={() => (multi ? onChange(on ? selected.filter((x) => x !== o.value) : [...selected, o.value]) : onChange(o.value))}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition ${on ? "border-teal-700 bg-teal-700 text-white" : "border-navy/10 bg-ivory hover:border-teal-600"}`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

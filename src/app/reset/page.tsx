"use client";

import { useState } from "react";
import { SiteHeader } from "@/components/Brand";
import { clearLocal, identity } from "@/lib/identity";

/** For the Roomee team: clears the one-report limit for THIS device (needs ROOMEE_ADMIN_CODE). */
export default function ResetPage() {
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  async function reset() {
    setMsg("Resetting…");
    const res = await fetch("/api/eligibility", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...(await identity()), reset: code }) });
    const j = await res.json().catch(() => ({}));
    if (res.ok) {
      clearLocal();
      setMsg(`Done — this device can take the assessment again. Rule: ${j.rule}. Storage: ${j.store}.`);
    } else setMsg(j.error || "Reset failed.");
  }
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-md flex-1 px-6 py-16">
        <h1 className="text-2xl font-extrabold">Team reset</h1>
        <p className="mt-2 text-sm text-navy-500">Lets this device take the assessment again. For testing only.</p>
        <input
          type="password"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Admin code"
          className="mt-6 w-full rounded-xl border border-navy/10 bg-white px-4 py-3 outline-none focus:border-teal-600"
        />
        <button onClick={reset} className="mt-3 rounded-full bg-teal-700 px-5 py-3 font-semibold text-white hover:bg-teal-800">
          Reset this device
        </button>
        {msg && <p className="mt-4 text-sm text-navy-700">{msg}</p>}
      </main>
    </>
  );
}

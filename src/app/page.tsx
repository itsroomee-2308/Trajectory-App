import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/Brand";

function HeroArt() {
  return (
    <svg viewBox="0 0 560 420" className="h-auto w-full" role="img" aria-label="A winding path through hills toward a rising sun">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#DCEAF5" />
          <stop offset="1" stopColor="#F7F6F1" />
        </linearGradient>
        <linearGradient id="road" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#A7E7D2" />
          <stop offset="1" stopColor="#E1F6E9" />
        </linearGradient>
        <clipPath id="frame">
          <rect width="560" height="420" rx="40" />
        </clipPath>
      </defs>
      <g clipPath="url(#frame)">
        <rect width="560" height="420" fill="url(#sky)" />
        <circle cx="360" cy="170" r="58" fill="#FFC58F" opacity="0.9" />
        <circle cx="360" cy="170" r="120" fill="#FFC58F" opacity="0.12" />
        <path d="M0 230 C90 190 170 200 250 215 C330 230 420 205 560 225 L560 420 L0 420Z" fill="#83C9B6" opacity="0.55" />
        <path d="M0 280 C110 240 200 250 290 262 C380 274 470 255 560 270 L560 420 L0 420Z" fill="#27B9AC" opacity="0.55" />
        <path d="M0 330 C120 300 220 305 320 318 C420 331 500 318 560 322 L560 420 L0 420Z" fill="#14566A" />
        <path d="M150 420 C190 360 250 330 300 300 C340 276 330 250 352 232 C340 255 352 276 330 300 C300 334 270 370 270 420Z" fill="url(#road)" />
      </g>
    </svg>
  );
}

const SOURCES = ["IMF", "RBI", "PLFS · MoSPI", "ICMR-INDIAB", "NFHS-6", "WEF Future of Jobs", "Aon · Mercer · Deloitte", "Peer-reviewed studies"];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-12 md:grid-cols-2 md:pt-20">
          <div>
            <h1 className="text-5xl font-extrabold leading-[1.05] sm:text-6xl">
              Your life.
              <br />
              <span className="text-teal-600">Your direction.</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-navy-700">
              A brutally honest forecast of where your career, money, health, mind, relationships and purpose are heading if nothing changes — backed by public data on millions of people like you. Then a roadmap, with the odds of it working.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/assessment" className="rounded-full bg-teal-700 px-6 py-3.5 font-semibold text-white shadow-sm hover:bg-teal-800">
                Get my forecast — free →
              </Link>
              <Link href="/sample" className="rounded-full border border-navy/15 bg-white px-6 py-3.5 font-semibold hover:bg-ivory">
                See a sample report
              </Link>
            </div>
            <p className="mt-4 text-sm text-navy-500">15 minutes · no sign-up · nothing stored</p>
          </div>
          <HeroArt />
        </section>

        {/* Assess / Explore / Plan */}
        <section id="how" className="mx-auto max-w-6xl px-5 py-12">
          <div className="grid gap-4 md:grid-cols-3">
            {[
              ["Assess", "Where you are today", "An eight-chapter Life Journey, one question at a time, scored 0–100 across six areas and compared with people like you."],
              ["Explore", "Where you're heading", "Short, mid and long-term forecasts — including the uncomfortable ones — each with the reason and the data behind it."],
              ["Plan", "The way out", "A phased roadmap built around your own 5-year goal, and the changes that move your odds the most."],
            ].map(([t, s, d]) => (
              <div key={t} className="rounded-3xl border border-navy/5 bg-white p-6">
                <p className="text-sm font-semibold uppercase tracking-wider text-teal-700">{t}</p>
                <h3 className="mt-1 text-xl font-bold">{s}</h3>
                <p className="mt-2 text-navy-500">{d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Honest */}
        <section className="mx-auto max-w-6xl px-5 py-12">
          <div className="grid gap-8 rounded-[2rem] bg-navy p-8 text-white md:grid-cols-2 md:p-12">
            <div>
              <h2 className="text-3xl font-extrabold">Brutal, not made up.</h2>
              <p className="mt-4 text-white/80">
                Most self-assessments flatter you. Roomee tells you what&apos;s likely to happen — debt traps, health decline, career plateaus — and shows its working. Every forecast carries the reason from your own answers and a &ldquo;Data says&rdquo; line from a public source.
              </p>
            </div>
            <div className="rounded-3xl bg-white/5 p-6 text-sm leading-relaxed">
              <p className="font-semibold text-teal">The 3BHK becomes a trap</p>
              <p className="mt-2">Buying a ₹1 crore 3BHK on today&apos;s income means a home-loan EMI of about ₹72,000 — more than your entire monthly surplus.</p>
              <p className="mt-2 italic text-white/60">Because you take home ₹95,000, spend ₹58,000 on essentials and already pay ₹22,500 in EMIs.</p>
              <p className="mt-3 rounded-xl bg-white/10 px-3 py-2 text-white/80">Data says: India household debt as a share of GDP: 45.5% (RBI Financial Stability Report)</p>
            </div>
          </div>
        </section>

        {/* Data */}
        <section id="data" className="mx-auto max-w-6xl px-5 py-12">
          <h2 className="text-3xl font-extrabold">Built on public data</h2>
          <p className="mt-3 max-w-2xl text-navy-500">
            Your answers are matched to national figures on pay, jobs, prices, debt and health. Your money is simulated 4,000 times over 10 years. The AI only writes the words — it can&apos;t change a number.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {SOURCES.map((s) => (
              <span key={s} className="rounded-full bg-mint px-4 py-2 text-sm font-semibold text-teal-800">
                {s}
              </span>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 pb-20 pt-6">
          <div className="flex flex-col items-start justify-between gap-6 rounded-[2rem] bg-mint p-8 md:flex-row md:items-center md:p-12">
            <div>
              <h2 className="text-3xl font-extrabold">Ready to see where you&apos;re headed?</h2>
              <p className="mt-2 text-navy-700">Understand · Explore · Evolve</p>
            </div>
            <Link href="/assessment" className="rounded-full bg-teal-700 px-6 py-3.5 font-semibold text-white hover:bg-teal-800">
              Start your Life Journey →
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

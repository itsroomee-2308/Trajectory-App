# Roomee — Your life. Your direction.

Roomee gives people a brutally honest, data-backed forecast of where their life is heading — career, money, health, mind, relationships and purpose — and a roadmap to change it.

- **No sign-up.** Answers and reports stay in the user's browser. Nothing is stored on the server.
- **Engine + AI.** Roomee's engine scores the answers, compares them with public data and simulates the user's money 4,000 times. Google Gemini then gets every answer word for word plus those results and has a free hand to write a deep, brutal, personal report — using its own knowledge of public data, the person's role, city and health condition — with its own odds for every life area.
- **One AI call per report**, so it fits Gemini's free tier. If the AI is unavailable (for example the free daily limit is used up), the user gets a clearly labelled basic report instead.

---

## Part 1 — Put Roomee online (no coding needed, about 15 minutes)

You need three free accounts: **GitHub** (where the code lives), **Google AI Studio** (the AI) and **Vercel** (the hosting).

### Step 1 — Get your Gemini API key
1. Go to **aistudio.google.com** and sign in with your Google account.
2. Click **Get API key** → **Create API key**.
3. Copy the key (it looks like a long string of letters and numbers). Keep it secret — anyone with it can spend your quota.

> **Important before real users:** under Google's Gemini API terms, the *free* tier is an "unpaid service" — Google may use prompts and responses to improve its products, and asks you not to send sensitive or personal information to it. Roomee sends health, mental-health and money answers. Before you open Roomee to the public, **turn on billing** for the Google Cloud project behind your key (in AI Studio, open your API key's project and set up a billing account). Check Google's current terms when you do this.

### Step 2 — Deploy on Vercel
1. Go to **vercel.com** and choose **Sign up → Continue with GitHub**.
2. Click **Add New… → Project**, find **Trajectory-App** and click **Import**.
3. Open **Environment Variables** and add:
   - Name: `GEMINI_API_KEY` — Value: the key from Step 1.
4. Click **Deploy**. After a minute or two you get a link like `trajectory-app.vercel.app`.

### Or: deploy on Render instead of Vercel
The repo includes a `render.yaml` file, so Render sets itself up:
1. Go to **render.com** and sign up with GitHub.
2. Click **New → Blueprint**, connect GitHub if asked, and pick **Trajectory-App**.
3. Render shows a service called **roomee**. When it asks for `GEMINI_API_KEY`, paste your key from Step 1.
4. Click **Apply** (or **Deploy Blueprint**). The first build takes a few minutes. Your link looks like `roomee.onrender.com` (Render may add a few characters if the name is taken).

On Render's free plan the app goes to sleep after a while with no visitors, and the next visitor waits up to a minute while it wakes up. To avoid that, switch the service to a paid plan in Render → **roomee → Settings → Instance type**. Every push to GitHub redeploys automatically.

### Step 3 — Check it works
- Open `your-link/api/health?test=1`. You should see `"gemini":"Working"`.
- Open `your-link/sample` to see a sample report.
- Take the assessment yourself. At the bottom of your report, under "How we calculated this", it should say the text was written by Google Gemini.

### Optional settings (Vercel → Project → Settings → Environment Variables, or Render → roomee → Environment)
| Name | What it does | Default |
| --- | --- | --- |
| `GEMINI_MODEL` | Which Gemini model writes the reports (comma-separated list allowed; the next is tried if one is missing or out of quota) | `gemini-3.6-flash`, then `gemini-3.8-flash` |
| `GEMINI_THINKING` | How hard Gemini thinks before writing: `low` (faster) or `medium` (deeper, slower) | `low` |
| `GEMINI_CONCURRENCY` | How many reports Gemini writes at the same time; others wait in a queue. Keep 2 on the free tier, raise to 6–10 on a paid key | `2` |
| `GEMINI_IDLE_SECONDS` | Give up on a reply if Gemini sends nothing for this long (then retry with lighter thinking) | `90` |
| `GEMINI_MAX_SECONDS` | Hard limit for one Gemini reply | `280` |
| `REPORTS_PER_HOUR_PER_IP` | Limits how many reports one person can make per hour (protects your API bill) | `6` |

After changing a setting on Vercel, go to **Deployments → ⋯ → Redeploy**. On Render, saving the change redeploys for you.

### One report per person
Roomee lets each person get **one full AI-written report**. Basic reports (when the AI was unavailable) don't count. A person is recognised by a device ID (cookie + browser storage) or by their device fingerprint on the same network, which also catches incognito mode. Only scrambled (hashed) values are stored.

To make this permanent (so it survives server restarts), connect a free Redis database:
1. Sign up at **upstash.com** → **Create Database** (Redis, any region near Singapore/Mumbai).
2. On the database page, open the **REST API** section and copy `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
3. In Render → roomee → **Environment**, add both, plus:
   - `ROOMEE_HASH_SECRET` — any long random text (set once, never change it — changing it forgets every device).
   - `ROOMEE_ADMIN_CODE` — a private code of your choice.
   - Optional `REPORT_LOCK_DAYS` — `0` (default) = one report ever; `90` = one every 90 days.

**Testing it yourself:** open `your-link/reset`, enter your `ROOMEE_ADMIN_CODE`, and that device can take the assessment again.

Without Upstash, the rule still works inside each browser, but the server forgets devices whenever it restarts or sleeps.

### Your own domain
Vercel → Project → **Settings → Domains** → add your domain and follow the instructions.

---

## Part 2 — How it's built (for any developer who helps you later)

| Area | Where |
| --- | --- |
| Questionnaire (the Life Journey, all chapters) | `src/lib/questions.ts` |
| Public-data library (every figure, source, link, date) | `src/lib/data/library.ts` |
| Scoring of the six life areas | `src/lib/engine/score.ts` |
| Money simulation (Monte Carlo, two scenarios + levers) | `src/lib/engine/simulate.ts` |
| Trajectory, odds, levers, facts | `src/lib/engine/analyze.ts` |
| Gemini client and model fallback | `src/lib/ai/gemini.ts` |
| Report-writing instructions for Gemini | `src/lib/ai/prompt.ts` |
| The report structure Gemini fills in | `src/lib/ai/narrative.ts` |
| Basic report used when Gemini isn't available | `src/lib/ai/fallback.ts` |
| Crisis keywords (Gemini also flags explicit intent) | `src/lib/ai/crisis.ts` |
| Sample report shown on /sample | `src/lib/sample-narrative.ts` |
| Report page | `src/components/Report.tsx` |
| Brand colours and fonts | `src/app/globals.css`, `public/brand/` |

**Stack:** Next.js 16 (App Router), TypeScript, Tailwind CSS 4, Recharts, `@google/genai`.

### Updating the data
Each figure in `src/lib/data/library.ts` has a value, source, link and date. When IMF, RBI, PLFS or a salary survey publishes new numbers, change the value, date and link, then commit — Vercel redeploys automatically.

### Run it on a computer
```bash
npm install
cp .env.example .env.local   # then paste your GEMINI_API_KEY into .env.local
npm run dev                  # open http://localhost:3000
```

### Checks
```bash
npx tsx scripts/try-engine.ts       # runs the engine on three test personas
npm run lint && npm run build
```

### Safety rules built in
- Every report ends with Tele-MANAS (14416).
- Explicit self-harm or suicidal intent in free text → a support screen instead of a report (answers kept, nothing charged).
- Gemini is told never to forecast suicide, self-harm or a family member's death, to point to specialists for treatment, and to recommend investment strategies rather than named products. Nothing else is restricted.

### Before a public launch
- Turn on Gemini billing (see Step 1).
- Have a lawyer review `/privacy`, `/terms`, the disclaimers, SEBI and health wording (both pages are marked as drafts).
- Check the brand name, domain and trademark (the brand kit notes these weren't checked).

import type { Narrative } from "./ai/narrative";

/**
 * A hand-written example of the AI report, for the made-up "Pune analyst" persona on /sample.
 * Money figures match Roomee's engine output for that persona; other figures are approximate
 * and attributed to public sources, as a Gemini-written report would do.
 */
export const SAMPLE_NARRATIVE: Narrative = {
  explicitSelfHarmIntent: false,
  trajectoryTitle: "At Risk → Debt trap and health decline",
  secondaryInfluences: ["Debt trap risk", "Untreated spine condition", "Career stall", "Loss of purpose"],
  headline: "Sunny, every major part of your life is drifting in the wrong direction at the same time — and the ₹10 lakh family loan you're about to take on will lock that drift in place.",
  outlook:
    "You're 29, with an MBA, a senior analyst title and a seven-year relationship — a foundation most people would envy. But your money, your health, your career and your sense of purpose are all sliding at once, and nothing in your answers shows a plan to stop it. Once the new loan starts, EMIs eat 52% of your ₹50,000 take-home, and essentials eat the rest. Your ankylosing spondylitis is untreated, you smoke daily and you don't exercise — a combination that speeds up spinal damage. Your career is stuck in IT services, where pay is rising slowest of any sector. If nothing changes, the next five years are about survival, not growth.",
  areas: {
    career: {
      score: 21,
      verdict: "You have a senior title but junior momentum — and you're in the slowest-paying corner of the job market.",
      analysis:
        "Three and a half years in, you strongly disagree that you're satisfied and strongly disagree that you're growing. You learned nothing new last month and you don't know if you'll move. That's the profile of someone being quietly overtaken. Business analysis in IT services is exactly the kind of role AI tools are reshaping first: requirement documents, reporting and basic analysis are being automated. The analysts who thrive are pairing domain knowledge with data skills (SQL, Python, BI tools) and product thinking. You haven't started that shift.",
      versusPeers:
        "Aon's 2026 survey puts average pay rises in India at 9.1%, but technology consulting and services at only 6.6%, the lowest of any sector. With no growth signals, Roomee's simulation puts your raises at around 4–5% a year, barely above IMF-forecast inflation of about 5%.",
      strengths: ["An MBA and a senior title give you a credible base for a switch", "Business-analysis experience transfers well into product, data and fintech roles"],
      risks: ["Real pay standing still for years", "First in line when IT services firms cut costs", "Skills going stale as AI automates routine analysis"],
    },
    finance: {
      score: 12,
      verdict: "Once the family loan starts, you'll be short every single month — before a single emergency.",
      analysis:
        "You take home ₹50,000. Essentials cost ₹24,000. Your existing ₹3 lakh loan costs ₹10,100 a month, and the ₹10 lakh loan for your father's home and car adds about ₹16,100. That's ₹26,200 in EMIs — 52% of your pay — leaving you about ₹189 short each month. You have no savings, so the first doctor's bill, wedding or job gap goes straight onto a credit card at 16%+ interest. You're not planning, and you feel completely insecure about money — rightly.",
      versusPeers:
        "RBI's Financial Stability Report shows household debt at a record 45.5% of GDP, driven by personal loans — you're part of that trend. Most financial planners treat EMIs above 40% of take-home pay as a danger zone; you'll be at 52%.",
      strengths: ["Your existing loan clears in about 3 years if you keep paying"],
      risks: ["Monthly shortfall from day one of the new loan", "Zero emergency buffer", "Emergency borrowing at card or app-loan rates"],
    },
    health: {
      score: 12,
      verdict: "Your spine is paying for every cigarette, and you're not getting it treated.",
      analysis:
        "You live with ankylosing spondylitis, a chronic inflammatory condition that, left unmanaged, can gradually fuse parts of the spine and reduce mobility. You're not under a doctor's care, you smoke daily, you don't exercise and you rate your diet and health as poor. Each of those makes the condition worse. Regular movement is one of the most effective treatments for AS, and you're doing none.",
      versusPeers:
        "A 2015 study in Rheumatology International found that in AS, current smoking is strongly linked to higher disease activity and long-term smoking to more spinal damage. ICMR-INDIAB data shows about 1 in 3 Indian adults already has high blood pressure and about 1 in 9 has diabetes — risks your habits push higher.",
      strengths: ["You're 29 — the window to change the course of AS is wide open"],
      risks: ["Faster spinal stiffening and pain", "Rising medical costs on top of EMIs", "Smoking-related heart and lung risk"],
    },
    mind: {
      score: 15,
      verdict: "You're running on empty, and you've stopped expecting things to get better.",
      analysis:
        "You rated your wellbeing 2 out of 10, feel anxious often, sleep 5–6 hours and never do anything for your mind. You wrote that you feel nihilism, like life has no purpose. That isn't laziness — it's what months of pressure without progress feel like. But it's also the thing most likely to stop you fixing everything else, because every change on this list needs energy you don't currently have.",
      versusPeers:
        "Surveys of young Indian professionals consistently find high rates of stress and burnout, especially among those carrying family financial responsibility. You're not unusual — but you're at the severe end.",
      strengths: ["You were honest about how you feel — that's where change starts"],
      risks: ["Burnout", "Drifting further into avoidance", "Low mood spilling into work and your relationship"],
    },
    relationships: {
      score: 43,
      verdict: "Your relationship is your strongest asset — and the one you're neglecting.",
      analysis:
        "Seven years together is real stability, but you don't spend enough quality time and you have only one person you could call in a crisis. Money stress, poor health and low mood are exactly what wears long relationships down. The question of marriage and shared finances is coming, and right now you'd walk into it with a monthly deficit.",
      versusPeers: "Financial strain is one of the most commonly cited causes of conflict in Indian marriages and long-term relationships.",
      strengths: ["A stable 7-year partnership", "You feel reasonably supported"],
      risks: ["Strain as money tightens", "Isolation — only one person to lean on"],
    },
    purpose: {
      score: 0,
      verdict: "You know what you want — money, travel, learning, your parents' wellbeing — but you're not moving toward any of it.",
      analysis:
        "You strongly disagree that you have a sense of purpose or are living up to your potential, you never reflect and you're not working toward any long-term goal. Yet your 5-year vision is clear. The gap between that vision and today's routine is what's creating the emptiness you described.",
      versusPeers: "Your relationships score (43) is your highest; purpose (0) is your lowest — the widest gap in your profile.",
      strengths: ["A clear 5-year vision", "Deep motivation to support your parents"],
      risks: ["Years passing on autopilot", "Regret about unused potential"],
    },
  },
  shortTerm: [
    {
      title: "You'll go into the red every month",
      forecast: "The moment the family loan starts, EMIs take ₹26,200 — 52% of your pay — and you're about ₹189 short each month. Roomee's simulation gives you a 20–30% chance of needing more than ₹1.5 lakh in emergency borrowing within three years.",
      because: "Because you take home ₹50,000, spend ₹24,000 on essentials and will owe ₹13 lakh with no savings.",
      dataSays: "RBI Financial Stability Report (Jun 2026): household debt at 45.5% of GDP, 58.4% of it non-housing personal borrowing.",
      chance: "20–30%",
    },
    {
      title: "Your raises won't beat inflation",
      forecast: "Expect raises of around 4–5% a year while prices rise about 5%. In real terms, your salary in three years buys what it buys today — or less.",
      because: "Because you're not growing, not learning and not planning a move.",
      dataSays: "Aon 2026: tech consulting and services pay rises 6.6% vs a 9.1% national average; IMF: India inflation about 5% in 2026-27.",
      chance: "High",
    },
    {
      title: "Your back gets worse, faster",
      forecast: "Untreated AS plus daily smoking and no exercise means more stiffness, more pain and worse sleep within 1–3 years — and the first big medical bill.",
      because: "Because you smoke daily, don't exercise and aren't seeing a doctor for your AS.",
      dataSays: "Rheumatology International (2015): current smoking linked to higher AS disease activity; long-term smoking to more spinal damage.",
      chance: "Very high",
    },
    {
      title: "Burnout becomes the default",
      forecast: "At 2/10 wellbeing, 5–6 hours of sleep and constant anxiety, the next two years are likely to bring a burnout spell — and with it, worse work and more avoidance.",
      because: "Because you feel anxious often, never do anything for your mind and feel life has no purpose.",
      dataSays: "WHO recognises burnout as an occupational phenomenon caused by chronic, unmanaged workplace stress.",
      chance: "High",
    },
  ],
  midTerm: [
    {
      title: "Overtaken by people who upskilled",
      forecast: "By your mid-thirties, analysts who added data, AI and product skills will lead teams and earn far more. You'll still be competing for the same roles on a shrinking middle ground.",
      because: "Because you spent zero hours learning last month and have no plan to move.",
      dataSays: "WEF Future of Jobs 2025: big-data, fintech and AI/ML specialists are the fastest-growing roles to 2030; 86% of employers expect AI to transform their business.",
      chance: "Very high",
    },
    {
      title: "Debt free — but with nothing to show",
      forecast: "You'll likely clear the ₹3 lakh loan, but the family loan runs for seven years. Roomee's simulation puts your median net worth at minus ₹1.1 lakh at age 34.",
      because: "Because every spare rupee goes to EMIs and there's no savings habit.",
      dataSays: "Roomee simulation (4,000 runs): median net worth −₹1.1 lakh in 5 years if nothing changes, ₹8.5 lakh on the roadmap.",
      chance: "Likely",
    },
    {
      title: "Your relationship absorbs the stress",
      forecast: "Marriage, a home or children will collide with a monthly deficit and poor health. That's when long relationships crack.",
      because: "Because you already lack quality time and your money is about to get tighter.",
      dataSays: "Financial strain is one of the most common sources of conflict in long-term relationships.",
      chance: "Moderate to high",
    },
  ],
  longTerm: [
    {
      title: "Your forties start from zero",
      forecast: "When the family loan finally clears around 36, you'll be starting retirement savings almost a decade late — just as your parents need more care.",
      because: "Because nothing is being saved or invested today.",
      dataSays: "RBI/MoSPI: India's household savings rate has fallen to about 6% of GDP in 2024-25.",
      chance: "Likely",
    },
    {
      title: "A body that limits your work",
      forecast: "Poorly controlled AS over 10–15 years can mean permanent stiffness in the spine, limited mobility and work you can't do.",
      because: "Because the condition is untreated and the habits that worsen it are daily.",
      dataSays: "Rheumatology International (2015): smoking associated with greater spinal damage in AS.",
      chance: "High without treatment",
    },
    {
      title: "Regret about the decade you lost",
      forecast: "The most likely long-term feeling isn't disaster — it's regret: the travel you didn't do, the skills you didn't learn, the parents you couldn't support as you wanted.",
      because: "Because your 5-year goal and your daily routine point in opposite directions.",
      dataSays: "Research on regret consistently finds people regret what they didn't do far more than what they did.",
      chance: "High",
    },
  ],
  oldAge:
    "With no retirement savings until your late thirties, you'd retire with a small corpus, likely depend on your own children or keep working past 60 — with a spine that may not cooperate. The good news: starting a ₹5,000 monthly SIP by 32 changes this picture completely.",
  worstCase:
    "You take on the family loan, your company runs layoffs in the next two years and you're out of work for four months. With no buffer you borrow on cards and loan apps, miss EMIs and damage your credit score. Stress pushes up your smoking, your AS flares, and medical bills stack on the debt — all while your relationship is under strain.",
  bestCaseWithoutChange:
    "You keep your job, pay every EMI on time and clear the family loan by 36. You're stable — but at 36 you're on roughly the same pay in real terms, in more pain, with no savings, still waiting for life to start.",
  probabilities: [
    { outcome: "Needs more than ₹1.5 lakh of emergency borrowing within 3 years", ifNothingChanges: "20–30%", withTheRoadmap: "5–15%", why: "EMIs at 52% of take-home pay" },
    { outcome: "Completely debt-free within 5 years", ifNothingChanges: "under 5%", withTheRoadmap: "85–95%", why: "Prepaying the costliest loan first" },
    { outcome: "Pay rises 30%+ within 2 years", ifNothingChanges: "5–10%", withTheRoadmap: "55–65%", why: "A prepared switch into a data or product role" },
    { outcome: "Noticeable decline in physical health within 5 years", ifNothingChanges: "80–90%", withTheRoadmap: "25–35%", why: "Untreated AS, daily smoking, no exercise" },
    { outcome: "Burnout or long low-motivation spell within 2 years", ifNothingChanges: "70–80%", withTheRoadmap: "30–40%", why: "Wellbeing 2/10, no coping practice" },
    { outcome: "Serious relationship strain within 3 years", ifNothingChanges: "45–55%", withTheRoadmap: "20–30%", why: "Money stress and too little quality time" },
    { outcome: "Living out your 5-year goal (travel, learning, supporting parents)", ifNothingChanges: "under 10%", withTheRoadmap: "50–60%", why: "Whether you act in the next 12 months" },
  ],
  hardTruths: [
    "Taking on the ₹10 lakh loan on these terms makes you poorer every month from day one.",
    "Your spine is getting worse because of choices you make daily, not bad luck.",
    "Your career won't fix your finances unless you change what you can do.",
    "The emptiness you feel comes from the gap between your goals and your days — and only action closes it.",
  ],
  careerDeepDive: {
    roleOutlook:
      "Business analysis in IT services is being squeezed from two sides: slower pay growth in the sector and AI tools that automate documentation, reporting and routine analysis. But business analysts who add data and AI skills are in demand in product companies, global capability centres (GCCs) and fintech — all growing strongly in Pune and Bengaluru. Your MBA plus BA experience is a strong launch pad for product analyst, data analyst or associate product manager roles.",
    skillsToAdd: [
      "SQL (advanced) — the single biggest pay lever for analysts",
      "Power BI or Tableau dashboards",
      "Python for data analysis (pandas)",
      "Using AI tools for analysis and requirements (and showing it)",
      "Product thinking: a PM course or certification",
    ],
    targetRoles: [
      "Product Analyst at a Pune product company or GCC",
      "Data Analyst / BI Analyst in fintech",
      "Associate Product Manager (stretch, 18–24 months)",
    ],
    payBenchmark:
      "At ₹50,000 a month take-home, you're likely below the typical range for MBA-qualified senior analysts in Pune; product and data analyst roles at GCCs and product companies often pay noticeably more. Check current ranges on Naukri, LinkedIn and AmbitionBox before you switch.",
  },
  moneyDeepDive: {
    debtPlan:
      "Before signing for your father's ₹10 lakh loan, sit down as a family: can it be split, taken in your father's name with you contributing, or reduced? If you must take it, keep paying the ₹3 lakh loan's EMI and put every extra rupee against it first (it's the costliest), then roll its ₹10,100 into the family loan once it's cleared.",
    savingsPlan: "First target: ₹24,000 (one month of essentials) within 6 months. Then ₹1.44 lakh (six months) over the next 2–3 years.",
    investingPlan: "Once the ₹3 lakh loan is gone, start a monthly SIP into a broad index fund — even ₹2,000 — and raise it with every pay rise.",
    monthlyBudget: "Essentials ₹22,000 (trim ₹2,000), EMIs ₹26,200, buffer ₹1,800 for now. After a switch: keep EMIs fixed and send half of every raise to savings.",
  },
  healthDeepDive: {
    keyRisks: "Progression of ankylosing spondylitis, smoking-related heart and lung disease, and the high blood pressure and diabetes that are common in Indian adults and made likelier by inactivity and poor diet.",
    conditionNotes:
      "AS responds well to treatment and daily movement. A rheumatologist can assess disease activity and discuss options, from physiotherapy and anti-inflammatories to biologic medicines. Stopping smoking is one of the most important things you can do for AS.",
    dailyHabits: ["Stretching and mobility exercises for 15–20 minutes every morning", "A 30-minute walk or swim daily", "Cut down and then quit smoking with medical support", "7–8 hours of sleep"],
    checkups: ["Rheumatologist now, then as advised", "Physiotherapist for an AS exercise plan", "Annual blood pressure, sugar and lipid tests"],
  },
  mindAndRelationships: {
    mind:
      "You wrote that life feels like it has no purpose. Take that seriously — not as a verdict on your life, but as a sign that you've been carrying too much for too long without progress. Talk to a counsellor in the next month; it's one of the fastest ways to get your energy back. And give your mind small wins: one completed workout, one finished course module, one rupee saved.",
    relationships:
      "Your partner is your biggest asset. Have an honest conversation about the family loan and your plans before you sign anything. Protect one evening a week for just the two of you, and rebuild a second and third person you could call in a crisis.",
    purpose:
      "Your 5-year goal — earn well, travel, learn, support your parents — is a real purpose. Write it down, put numbers on it, and review it every 90 days with Roomee. Purpose isn't found; it's built by moving toward something.",
  },
  roadmap: [
    {
      name: "Reset your body and mind",
      timeframe: "Months 0–3",
      goal: "Stop the bleeding in health and energy.",
      actions: ["Book a rheumatologist and a counsellor this month", "Start a quit-smoking plan with your doctor", "Daily 20-minute AS mobility routine", "Sleep 7 hours"],
      milestones: ["Diagnosis and treatment plan for AS", "Smoking cut by half"],
      chanceOfSuccess: "70%",
      whatCouldDerailIt: "Putting appointments off because work feels urgent.",
    },
    {
      name: "Take control of the debt",
      timeframe: "Months 0–12",
      goal: "Avoid the monthly deficit and build a first buffer.",
      actions: ["Renegotiate the family loan before signing", "Cut essentials by ₹2,000", "Prepay the ₹3 lakh loan first", "Build a ₹24,000 buffer"],
      milestones: ["No month in the red", "One month of essentials saved"],
      chanceOfSuccess: "65%",
      whatCouldDerailIt: "Signing the family loan unchanged.",
    },
    {
      name: "Skills and the switch",
      timeframe: "Months 3–18",
      goal: "Move into a data or product role for a 30%+ jump.",
      actions: ["SQL and Power BI in 3 months, 5 hours a week", "Build 2 portfolio projects from your BA work", "Apply to 10 Pune GCCs and product firms", "Negotiate with an offer in hand"],
      milestones: ["Certification done", "First offer at 30%+ higher pay"],
      chanceOfSuccess: "55–65%",
      whatCouldDerailIt: "Stopping learning after the first month.",
    },
    {
      name: "Build wealth and freedom",
      timeframe: "Years 2–5",
      goal: "Turn higher pay into savings, travel and support for your parents.",
      actions: ["Six-month emergency fund", "SIP into a broad index fund, raised every year", "One planned trip a year", "A set monthly amount for your parents"],
      milestones: ["Positive net worth by year 4", "₹8.5 lakh median net worth by year 5"],
      chanceOfSuccess: "50–60%",
      whatCouldDerailIt: "Lifestyle spending rising with every raise.",
    },
  ],
  realisticTimeline: {
    oneYear: "Treated AS, smoking down or quit, a ₹24,000 buffer, SQL and Power BI done — about 65% likely if you start this month.",
    twoToThreeYears: "A data or product role at 30%+ higher pay and the ₹3 lakh loan gone — about 55–60% likely.",
    fiveYears: "Positive net worth of around ₹8.5 lakh, a growing SIP and the family loan well under control — about 50% likely.",
    sevenToTenYears: "Debt-free, investing every month, travelling and supporting your parents — about 45–50% likely.",
  },
  keyTakeaways: [
    "Don't sign the family loan on today's terms.",
    "See a rheumatologist and start quitting smoking this month.",
    "Learn SQL and BI tools and switch out of IT services within 18 months.",
    "Build one month of buffer before anything else.",
    "Talk to a counsellor — energy is the first thing to fix.",
  ],
  closing: "You're not doomed, Sunny. But the clock is running, and the next 12 months decide which of these two futures you live.",
  sourcesReferred: [
    "RBI Financial Stability Report (Jun 2026)",
    "Aon Salary Increase & Turnover Survey 2025-26",
    "IMF World Economic Outlook (Oct 2026)",
    "WEF Future of Jobs Report 2025",
    "ICMR-INDIAB study, The Lancet Diabetes & Endocrinology",
    "Rheumatology International (2015), smoking and AS",
    "RBI/MoSPI household savings data",
  ],
};

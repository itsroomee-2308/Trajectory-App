import type { Narrative } from "./ai/narrative";

/**
 * A hand-written example of the AI report for "Kabir", a fictional person used on /sample.
 * Any resemblance to a real person is coincidental. Money figures match Roomee's engine output
 * for this persona; other figures are approximate and attributed to public sources, as a
 * Gemini-written report would do.
 */
export const SAMPLE_NARRATIVE: Narrative = {
  explicitSelfHarmIntent: false,
  identityName: "The Overstretched Provider",
  identityLine: "You carry your family's finances well — but you're paying for that stability with your health, your evenings and a career that has quietly stopped climbing.",
  topInsights: [
    { title: "Your hours aren't buying a promotion", detail: "60+ hour weeks, no promotion in two years and flat pay. The extra 20 hours a week are going into execution, not into the growth results that get people to Head of Marketing.", area: "career" },
    { title: "Prediabetes is your cheapest problem to fix — today", detail: "At 32, with no exercise, 5–6 hours of sleep and no doctor involved, you're on the path ICMR data shows 15.3% of Indian adults are on. Lifestyle change reverses it now; in ten years it won't.", area: "health" },
    { title: "The 3BHK would turn your best area into your worst", detail: "Money is stable today: EMIs at 24% of pay and ₹14,500 left each month. An ₹80 lakh home loan would add an EMI of about ₹72,000 — pushing repayments to roughly all of your take-home.", area: "finance" },
  ],
  connections: [
    { from: "career", to: "health", title: "Long hours are feeding your prediabetes", explanation: "60+ hour weeks leave no room to exercise, push sleep down to 5–6 hours and make late, heavy dinners normal — the exact pattern that moves prediabetes toward diabetes.", lever: "Cap work at 50 hours and use the 10 hours you win back for a daily walk and earlier nights." },
    { from: "career", to: "relationships", title: "Work is taking the evenings your family needs", explanation: "You see the people you love about once a week and your wife says you're never really present. Your daughter's early years are being spent on campaigns that aren't moving your career.", lever: "One protected, phone-free evening a week with your wife and a weekend morning with your daughter." },
    { from: "health", to: "mind", title: "Short sleep is making everything feel harder", explanation: "5–6 hours of sleep, rarely waking rested and almost no recharge time add up to feeling overwhelmed and behind — which then makes it harder to change anything.", lever: "A hard stop on screens at 10 p.m. to get to 7 hours." },
    { from: "finance", to: "mind", title: "The house is already weighing on you", explanation: "You rated your money security 2 out of 5 even though your numbers are decent. Planning a stretch home purchase on today's income keeps that worry switched on.", lever: "Set a rule: buy only when total EMIs stay under half your take-home." },
  ],
  trajectoryTitle: "At Risk → Burnout and a quiet health slide",
  secondaryInfluences: ["Burnout from 60+ hour weeks", "Untreated prediabetes", "A marriage running on empty", "Career on autopilot"],
  headline:
    "Kabir, your money looks fine on paper — but you're paying for it with your health, your marriage and your career, and the 3BHK you're dreaming of would make all three worse.",
  outlook:
    "At 32 you earn ₹95,000 a month, your EMIs are a manageable 24% of pay and you have about two and a half months of savings. That's the part of your life that works. Everything else is being spent to keep it working: 60+ hour weeks, 5–6 hours of sleep, untreated prediabetes, no exercise, weekly drinking, and a wife who says you're never really present. Your career, meanwhile, has stalled at manager level in a sector where marketing is being rebuilt around data and AI. If nothing changes, the next five years bring a promotion you may not get, a home loan you can't comfortably carry, and a body and marriage that pay the bill.",
  areas: {
    career: {
      score: 26,
      verdict: "Eight years in and working 60+ hours, you're running hard on a treadmill that isn't taking you to Head of Marketing.",
      analysis:
        "You told us you feel stuck, your pay hasn't really moved in two years, there's been no promotion, and you rarely learn anything new. You're considering a move but haven't started. That's a manager who is being used for execution, not being groomed for leadership. In D2C, the people who become Heads of Marketing own the numbers — performance marketing, retention, unit economics and, increasingly, AI-driven content and targeting. If your week is spent firefighting campaigns, you're building stamina, not a promotion case.",
      versusPeers:
        "Aon's 2026 survey projects retail pay rises at about 9.5%, slightly above the 9.1% national average. Roomee's simulation puts your raises at around 8% a year — below your own sector — because you feel stuck and you're rarely learning. WEF's Future of Jobs 2025 finds 86% of employers expect AI to transform their business by 2030; marketing is one of the first functions it reshapes.",
      strengths: ["An MBA and 8 years of D2C experience — a sought-after combination", "You can clearly handle pressure and volume"],
      risks: ["Stuck at manager level while younger, data-fluent marketers overtake you", "Burnout making your work worse just as you need to stand out", "AI tools commoditising campaign execution"],
      actions: ["Take ownership of one revenue or retention number this quarter", "Spend 3 hours a week on growth analytics and AI marketing tools", "Talk to 10 Heads of Growth in Hyderabad in the next 6 months"],
    },
    finance: {
      score: 49,
      verdict: "Your money is stable today — but your 5-year goal, as it stands, would break it.",
      analysis:
        "You take home ₹95,000. Essentials cost ₹46,000 and everything else another ₹12,000 — high, because Hyderabad rent and a child are expensive — and EMIs take ₹22,500 (24% of pay) on ₹7.5 lakh of loans. That leaves about ₹14,500 a month. You have ₹1.2 lakh saved, about two and a half months of essentials. That's genuinely better than most people your age. The danger is the 3BHK: a well-located 3BHK in Hyderabad can easily cost ₹1 crore or more. An ₹80 lakh home loan at around 9% over 20 years means an EMI of roughly ₹72,000 — about 76% of your current take-home, on top of the loans you already have.",
      versusPeers:
        "RBI's Financial Stability Report puts household debt at 45.5% of GDP, with personal and other non-housing loans making up 58.4% of borrowing. You're carrying car and card debt before you've even started on a home. India's household savings rate has fallen to about 6% of GDP — you're saving more than most, but not enough for a house.",
      strengths: ["EMIs at a healthy 24% of pay", "Two months of savings already", "Roomee's simulation shows a solid path to a 6-month emergency fund"],
      risks: ["A home loan that would push EMIs past 90% of pay", "High fixed costs leaving little room for a shock", "Credit-card debt quietly costing 30%+ a year if it isn't cleared"],
      actions: ["Clear the credit-card balance first", "Grow the emergency fund to ₹3.5 lakh", "Start a separate SIP for a home deposit"],
    },
    health: {
      score: 27,
      verdict: "Prediabetes at 32, with no treatment and no exercise, is how diabetes at 40 starts.",
      analysis:
        "You have prediabetes and you're not under a doctor's care. You don't exercise on any day, your eating is inconsistent, you drink weekly, you smoke now and then and you sleep 5–6 hours — every one of those pushes blood sugar the wrong way. But prediabetes is a warning light, not a diagnosis to wait on: lifestyle changes made now are what decide whether it becomes diabetes.",
      versusPeers:
        "ICMR-INDIAB, published in The Lancet Diabetes & Endocrinology, found 15.3% of Indian adults have prediabetes, 11.4% have diabetes and 35.5% have high blood pressure. You're already in the group that turns into the second figure if nothing changes.",
      strengths: ["You're not a daily smoker", "Caught early — prediabetes is very responsive to lifestyle change"],
      risks: ["Progression to type 2 diabetes", "Heart risk from stress, smoking and poor sleep", "Weight gain from long sedentary days"],
      actions: ["See a physician this month and get HbA1c and a lipid profile", "A 30-minute walk every day", "Cut alcohol and cigarettes to zero"],
    },
    mind: {
      score: 30,
      verdict: "You're not tired, you're depleted — and you've normalised it.",
      analysis:
        "You rate your wellbeing 5 out of 10, you often feel overwhelmed and behind in life, you rarely do anything that recharges you, and it's been like this for 3–6 months. You wrote that you're always working and still never ahead. That's the signature of burnout: effort rising while satisfaction and progress fall. It's also what makes you less present at home.",
      versusPeers:
        "The WHO classifies burnout as an occupational phenomenon caused by chronic, unmanaged workplace stress. Long hours with low control and low progress is the classic pattern.",
      strengths: ["You've noticed it — and you named it honestly"],
      risks: ["Burnout spell or health scare forcing a break", "Irritability and absence at home", "Decisions made from exhaustion"],
      actions: ["A hard stop on work most evenings", "One thing a week that genuinely recharges you", "Talk to a counsellor about stress"],
    },
    relationships: {
      score: 39,
      verdict: "Your wife is telling you exactly what's wrong. Believe her.",
      analysis:
        "Married, with a young daughter, you feel supported by your wife — but you rate your happiness together 3 out of 5, you only half agree on the big decisions ahead, you get real time with the people you love about once a week, and your wife says you're never really present. The marriage isn't failing, but it's running on empty, and the years when your daughter is small don't come back.",
      versusPeers: "Long working hours and work stress spilling into home life are among the most common sources of strain for young families in Indian cities.",
      strengths: ["Two or three people you could call in a crisis", "A partner who still tells you the truth"],
      risks: ["Growing distance in the marriage", "Missing your daughter's early years", "Home becoming another place you feel you're failing"],
      actions: ["One phone-free evening a week with your wife", "A protected weekend morning with your daughter", "Talk honestly about the house and your hours"],
    },
    purpose: {
      score: 31,
      verdict: "Your goals are clear; your weeks have nothing to do with them.",
      analysis:
        "You want a 3BHK, the Head of Marketing title, a good school for your daughter and time with your family. But your sense of direction is shaky, you often don't follow through, and you don't feel you're living up to your potential. Right now your goals compete with each other — a bigger house and a bigger job both mean less time, which is the thing you say you want most.",
      versusPeers: "Your relationships score is your highest and your career score your lowest — a sign that you've been optimising for stability, not direction.",
      strengths: ["A clear, family-centred 5-year vision"],
      risks: ["Reaching 40 with the title and house but not the life", "Drifting from one year-end appraisal to the next"],
      actions: ["Decide what comes first: the title, the house or the time", "Write down one 12-month goal and review it monthly"],
    },
  },
  shortTerm: [
    {
      title: "Burnout arrives before the promotion",
      forecast:
        "At 60+ hours a week, 5–6 hours of sleep and work that often leaves you exhausted, a burnout spell or health scare in the next two years is more likely than a promotion. When it comes, it will cost you both time and credibility at work.",
      because: "Because you work 60+ hours, often feel exhausted by work and rarely do anything that recharges you.",
      dataSays: "WHO: burnout is an occupational phenomenon resulting from chronic workplace stress that has not been successfully managed.",
      chance: "Very high",
    },
    {
      title: "Prediabetes moves toward diabetes",
      forecast: "With no exercise, inconsistent eating, weekly drinking and short sleep, your blood sugar and cholesterol are likely to keep rising over the next 1–3 years.",
      because: "Because you have untreated prediabetes and don't exercise.",
      dataSays: "ICMR-INDIAB (The Lancet Diabetes & Endocrinology): 15.3% of Indian adults have prediabetes and 11.4% have diabetes.",
      chance: "High",
    },
    {
      title: "Your pay trails your own sector",
      forecast: "Expect raises of about 8% a year while your sector averages around 9.5%. After inflation, your take-home in three years buys only a little more than it does today.",
      because: "Because you feel stuck, your pay hasn't moved in two years and you rarely learn anything new.",
      dataSays: "Aon 2026: retail pay rises projected at 9.5% vs a 9.1% national average; IMF: India inflation about 5% in 2026-27.",
      chance: "Likely",
    },
    {
      title: "The marriage gets quieter, then colder",
      forecast: "If your hours and absence stay the same, the next two years bring more arguments about time and fewer good days together — exactly when your daughter needs both of you.",
      because: "Because you get real time with loved ones about once a week and your wife says you're never really present.",
      dataSays: "Work stress spilling into home life is a well-documented driver of relationship strain.",
      chance: "High",
    },
  ],
  midTerm: [
    {
      title: "The 3BHK becomes a trap",
      forecast:
        "Buying a ₹1 crore 3BHK on today's income would mean a home-loan EMI of roughly ₹72,000 on top of your existing EMIs — more than your entire monthly surplus. You'd need to work even harder just to stand still.",
      because: "Because you take home ₹95,000, spend ₹58,000 a month and already pay ₹22,500 in EMIs.",
      dataSays: "RBI Financial Stability Report (Jun 2026): household debt at 45.5% of GDP.",
      chance: "High, if you buy before your income rises",
    },
    {
      title: "Passed over for Head of Marketing",
      forecast: "By 35–37, Head of Marketing roles in D2C go to people who own growth numbers and AI-driven marketing. Without those, you're likely to stay a senior manager while the title goes to someone else.",
      because: "Because you're rarely learning and your week is spent on execution.",
      dataSays: "WEF Future of Jobs 2025: 86% of employers expect AI and information processing to transform their business by 2030.",
      chance: "Likely",
    },
    {
      title: "Comfortable money, uncomfortable life",
      forecast: "Roomee's simulation puts your median net worth at about ₹20 lakh in five years if nothing changes — decent, but far from a home deposit and nowhere near the life you described.",
      because: "Because your monthly surplus is about ₹14,500 and grows slowly with 8% raises.",
      dataSays: "Roomee simulation (4,000 runs): median net worth ₹20.3 lakh in 5 years with no change, ₹42.6 lakh on the roadmap.",
      chance: "Likely",
    },
  ],
  longTerm: [
    {
      title: "Diabetes by your early forties",
      forecast: "If prediabetes goes untreated for a decade alongside long hours and little exercise, type 2 diabetes in your early forties is a realistic outcome — with heart risk to match.",
      because: "Because you already have prediabetes at 32.",
      dataSays: "ICMR-INDIAB: about 1 in 3 Indian adults has high blood pressure and about 1 in 9 has diabetes.",
      chance: "High without change",
    },
    {
      title: "A good salary, a distant family",
      forecast: "By your early forties you're likely financially secure but tired, with a daughter who grew up with an absent father and a marriage that runs on logistics.",
      because: "Because you're trading time with your family for work that isn't moving you forward.",
      dataSays: "Research on regret consistently finds people regret time not spent with family far more than missed work.",
      chance: "Moderate to high",
    },
    {
      title: "Net worth grows — slowly",
      forecast: "Your simulation shows median net worth of about ₹78 lakh after 10 years if nothing changes, against about ₹1.7 crore on the roadmap. The gap is the price of standing still.",
      because: "Because small monthly differences in pay and savings compound for a decade.",
      dataSays: "Roomee simulation (4,000 runs).",
      chance: "Likely",
    },
  ],
  oldAge:
    "Your finances give you a real chance of a secure retirement — if a home loan doesn't swallow your savings years. Your health is the bigger risk: decades of untreated metabolic problems can mean managing diabetes and heart disease through your sixties, with medical bills to match.",
  worstCase:
    "You buy the 3BHK at a stretch, push your hours even higher to justify a promotion, and burn out within two years. A health scare forces time off, the promotion goes elsewhere, the EMIs don't stop, and the marriage takes the strain at the worst possible moment.",
  bestCaseWithoutChange:
    "You keep your job, your raises cover inflation, and you eventually buy a smaller home. You're stable at 40 — but tired, heavier, on medication and not much closer to the life you described.",
  probabilities: [
    { outcome: "Burnout or a long low-energy spell within 2 years", ifNothingChanges: "65–75%", withTheRoadmap: "25–35%", why: "60+ hour weeks, frequent exhaustion, 5–6 hours of sleep" },
    { outcome: "Prediabetes progresses to diabetes within 10 years", ifNothingChanges: "45–55%", withTheRoadmap: "15–25%", why: "No exercise, inconsistent diet, untreated" },
    { outcome: "Becomes Head of Marketing within 5 years", ifNothingChanges: "10–20%", withTheRoadmap: "40–50%", why: "Growth skills and a deliberate move" },
    { outcome: "Take-home pay doubles within 5 years", ifNothingChanges: "under 5%", withTheRoadmap: "10–20%", why: "Raises around 8% a year vs about 11% on the roadmap" },
    { outcome: "Has 6 months of expenses saved in 3 years", ifNothingChanges: "85–95%", withTheRoadmap: "over 95%", why: "₹14,500 monthly surplus" },
    { outcome: "Serious marriage strain within 3 years", ifNothingChanges: "40–50%", withTheRoadmap: "15–25%", why: "Time together once a week, absence at home" },
    { outcome: "Buys a 3BHK within 5 years without EMIs over 50% of pay", ifNothingChanges: "10–20%", withTheRoadmap: "45–55%", why: "Income growth and a bigger down payment" },
  ],
  hardTruths: [
    "Your hours aren't buying you a promotion; they're buying you burnout.",
    "Prediabetes is the last stage where reversing course is easy, and you're not using it.",
    "The 3BHK on today's income would make you poorer, busier and more stressed.",
    "Your wife isn't complaining — she's warning you.",
  ],
  careerDeepDive: {
    roleOutlook:
      "D2C marketing in India is shifting from campaign execution to growth ownership: performance marketing, retention and CRM, pricing, and AI-generated content and targeting. Generative AI is rapidly automating copy, creative variants and reporting, so managers who only run campaigns are being squeezed, while those who can tie marketing to revenue and margin are in demand. Hyderabad's growing consumer and quick-commerce scene gives you options — if your profile shows growth results, not just activity.",
    skillsToAdd: [
      "Growth marketing and unit economics (CAC, LTV, contribution margin)",
      "Marketing analytics: GA4, SQL basics and a BI dashboard tool",
      "AI tools for creative, content and audience targeting — with results to show",
      "Retention and CRM strategy",
      "Leading a team through change, not just managing tasks",
    ],
    targetRoles: [
      "Head of Growth or Senior Growth Manager at a D2C or quick-commerce brand",
      "Associate Director, Marketing at a larger consumer company",
      "Head of Marketing at a smaller, fast-growing brand (a step up in title)",
    ],
    payBenchmark:
      "₹95,000 a month take-home is reasonable for a marketing manager with 8 years of experience, but growth and performance leaders in Hyderabad's consumer sector often earn noticeably more. Check current ranges on Naukri, LinkedIn and AmbitionBox before negotiating or switching.",
  },
  moneyDeepDive: {
    debtPlan: "Clear any credit-card balance first — it's the most expensive debt you have. Then keep paying the car loan normally. Don't add a home loan until your existing loans are smaller and your income is higher.",
    savingsPlan: "Your 6-month emergency target is about ₹3.5 lakh. At ₹14,500 a month you'll get there in about 16 months — keep it in a separate account you don't touch.",
    investingPlan: "Alongside the emergency fund, start a monthly SIP into a broad index fund and a separate home-deposit fund. A bigger down payment is what makes the 3BHK safe.",
    monthlyBudget: "Essentials ₹55,000 (trim ₹3,000), EMIs ₹22,500, emergency fund ₹10,000, investing ₹5,000, guilt-free family spending ₹2,500.",
  },
  healthDeepDive: {
    keyRisks: "Progression from prediabetes to type 2 diabetes, heart disease risk from stress and smoking, and the effects of short sleep and weekly drinking.",
    conditionNotes:
      "Prediabetes is highly responsive to lifestyle change: regular activity, modest weight loss, better sleep and less alcohol can bring blood sugar back toward normal. A doctor can also check your cholesterol and blood pressure. Waiting is the expensive choice.",
    dailyHabits: ["A 30-minute brisk walk every day, even split into two", "No screens and no work after 10 p.m., to protect 7 hours of sleep", "Cut alcohol to occasional and stop smoking", "Swap refined carbs and late heavy dinners for protein and vegetables"],
    checkups: ["See a physician or endocrinologist this month", "HbA1c and a lipid profile now, then every 3–6 months", "Blood pressure checked every quarter"],
  },
  mindAndRelationships: {
    mind:
      "You said you're always working and still never ahead. That feeling won't go away with more effort; it goes away with boundaries and progress you can see. Set a hard stop on work most evenings, protect your sleep and consider talking to a counsellor about stress — it's one of the fastest ways to get your energy back.",
    relationships:
      "Start with the simplest thing: one fully present evening a week with your wife, phone away, and a protected weekend morning with your daughter. Then have the honest conversation about the house, your hours and what you both actually want from the next five years.",
    purpose:
      "Your goals are good, but they pull against each other. Decide what comes first. If time with your family matters most, the right job may be the one that pays well and lets you go home — and the right house may be smaller or later.",
  },
  roadmap: [
    {
      name: "Stop the burnout",
      timeframe: "Months 0–3",
      goal: "Get your energy, sleep and evenings back.",
      actions: ["Cap work at 50 hours and agree priorities with your manager", "Hard stop most evenings; protect 7 hours of sleep", "One present evening a week with your wife", "Talk to a counsellor about stress"],
      milestones: ["Average week under 50 hours", "7 hours of sleep on most nights"],
      chanceOfSuccess: "65%",
      whatCouldDerailIt: "A big launch that pulls you back into 70-hour weeks.",
    },
    {
      name: "Reverse prediabetes",
      timeframe: "Months 0–6",
      goal: "Bring your blood sugar and cholesterol back toward normal.",
      actions: ["See a physician and get HbA1c and lipids tested", "30-minute walk daily", "Cut alcohol to occasional and stop smoking", "Fix dinner timing and portions"],
      milestones: ["HbA1c down at the 3-month test", "5% weight loss if advised"],
      chanceOfSuccess: "60–70%",
      whatCouldDerailIt: "Stopping once the first test looks better.",
    },
    {
      name: "Build your Head of Marketing case",
      timeframe: "Months 3–18",
      goal: "Own growth numbers and get the title — here or elsewhere.",
      actions: ["Take ownership of one revenue or retention metric", "Learn growth analytics and AI marketing tools, 3 hours a week", "Publish 2 case studies of results you drove", "Talk to 10 founders or Heads of Growth in Hyderabad"],
      milestones: ["A measurable growth result with your name on it", "A senior role offer or internal promotion"],
      chanceOfSuccess: "45–55%",
      whatCouldDerailIt: "Letting execution work fill every hour again.",
    },
    {
      name: "Make the home affordable",
      timeframe: "Years 1–5",
      goal: "Buy a home without EMIs over half your pay.",
      actions: ["Clear card debt, then finish the car loan", "Build a ₹3.5 lakh emergency fund", "A separate SIP for the home deposit", "Buy only when total EMIs stay under 45–50% of take-home"],
      milestones: ["Emergency fund complete in about 16 months", "Median net worth about ₹43 lakh by year 5 on the roadmap"],
      chanceOfSuccess: "50–55%",
      whatCouldDerailIt: "Buying early because prices are rising.",
    },
  ],
  realisticTimeline: {
    oneYear: "Under 50-hour weeks, better sleep, HbA1c improving, card debt cleared and a growing emergency fund — about 60% likely if you start this month.",
    twoToThreeYears: "A Head of Growth or Associate Director role with a 25–35% raise, and a full emergency fund — about 45–50% likely.",
    fiveYears: "Net worth around ₹43 lakh, a home bought on safe terms or a deposit ready, and a family that sees you — about 45–55% likely.",
    sevenToTenYears: "Head of Marketing or equivalent, a healthy metabolic profile and a net worth heading past ₹1 crore — about 40% likely.",
  },
  keyTakeaways: [
    "Working more hours is not your path to Head of Marketing; owning growth results is.",
    "Treat prediabetes now, while it's easy to reverse.",
    "Don't buy the 3BHK until your total EMIs would stay under half your pay.",
    "Give your wife and daughter protected time every week.",
    "Your money is stable — use it to buy time, not more stress.",
  ],
  closing: "You've built the stable base, Kabir. The next 12 months decide whether it carries the life you want — or just the job.",
  sourcesReferred: [
    "Aon Salary Increase & Turnover Survey 2025-26",
    "IMF World Economic Outlook (Oct 2026)",
    "RBI Financial Stability Report (Jun 2026)",
    "WEF Future of Jobs Report 2025",
    "ICMR-INDIAB study, The Lancet Diabetes & Endocrinology",
    "WHO, burnout as an occupational phenomenon (ICD-11)",
    "RBI/MoSPI household savings data",
  ],
};

import type { Answers } from "./questions";

/** Fictional test personas, used for engine checks and the "see a sample report" demo. */
export const PERSONAS: Record<string, Answers> = {
  // Kabir — the public sample. Overworked, debt-heavy marketing manager with prediabetes.
  sample_manager: {
    A01: "Kabir", A02: 32, A03: "male", A04S: "Telangana", A04C: "Hyderabad", A05: "masters", A06: "spouse_kids", A07: "fully", A08: "3", A09: "children", A10: ["child", "money"],
    C01: "fulltime", C02: "retail", C02T: "Marketing Manager at a D2C consumer brand", C03: "7-10", C04: "manager", C08: "stuck", C07: 3, C09: "somewhat", C10: "no", C11: "same", C12: 3, C13: "60+", C14: "often", C15: "considering",
    C39: ["income", "growth", "balance"], C40: "stagnation",
    M01: 95000, M05: 46000, M06: 12000, M09: 120000, M03: 5, M07: 8000, M10: "<50k", M11: ["vehicle"], M14: "yes", M15: ["personal", "vehicle", "card"], M16: 750000, M17: 22500, M18: "12-18", M19: "sometimes",
    M20: "unsure", M22: "employer", M24: "irregular", M25: 2,
    R01: "married", R04: "4-7", R05: 4, R07: 3, R08: 3, R03: "yes", R09: "1", R10: "moderately", R11: 4, R12: "weekly", R13: "2-3", R14: "few", R16: "sometimes", R17: "minor",
    W01: 5, W02: "often", W03: "often", W04: "sometimes", W05: "sometimes", W14: 3, W15: "3-6m", W16: "no", W07: 3, W09: 3, W11: "often", W13: "rarely",
    H01: "average", H02: 2, H03: "sometimes", H06: "0", H07: "inconsistent", H08: "5-6", H09: "rarely", H11: "occasionally", H12: "weekly", H05: "unwell", H14: "yes", H15: ["metabolic"], H15N: "prediabetes", H16: "yes", H17: 2, H18: "no", H19: ["energy", "weight", "sleep"],
    P01: 3, P03: "somewhat", P04: 2, P06: "rarely", P08: 3, P09: ["time", "procrastination", "family"], P10: 2, P14: 3, P12: ["family", "freedom", "health", "career", "peace"], P13: "freedom",
    F01: ["finance", "health", "career"], F02: "debt", F03: ["leadership", "home", "family"], F03T: "Head of Marketing at a bigger brand earning ₹2.5 lakh a month, a 3BHK in Hyderabad, my daughter in a good school, and weekends with my family instead of on my laptop.",
    F04: 1, F05: 4, F06: "money", F07: "2-5", F08: 4, F09: ["family", "health"], F10: 2, F11: ["money", "career"], F12: "direct",
    F13: "I'm always working and still never ahead. My wife says I'm never really present at home.",
  },
  // Ananya — well-paid engineer doing well, saving steadily.
  thriving_engineer: {
    A01: "Ananya", A02: 28, A03: "female", A04S: "Karnataka", A04C: "Bengaluru", A05: "bachelors", A06: "shared", A07: "no", A09: "no", A10: ["job"],
    C01: "fulltime", C02: "it", C02T: "Senior Software Engineer", C03: "4-6", C04: "senior", C08: "thriving", C07: 4, C09: "yes", C10: "yes", C11: "up_big", C12: 4, C13: "41-50", C14: "rarely", C15: "no",
    C39: ["growth", "income", "leadership"], C40: "obsolete",
    M01: 185000, M05: 52000, M06: 28000, M09: 600000, M03: 5, M10: "10-25L", M14: "no", M20: "no", M22: "both", M24: "active", M25: 4,
    R01: "relationship", R04: "1-3", R05: 5, R07: 4, R08: 4, R03: "no", R11: 4, R12: "several", R13: "4+", R14: "several", R16: "rarely", R17: "no",
    W01: 8, W02: "sometimes", W03: "sometimes", W04: "rarely", W05: "often", W07: 4, W09: 4, W11: "rarely", W13: "several",
    H01: "good", H02: 4, H03: "rarely", H06: "3-4", H07: "balanced", H08: "7-8", H09: "often", H11: "never", H12: "occasionally", H05: "annual", H14: "no", H19: ["strength", "fitness"],
    P01: 4, P03: "clear", P04: 4, P06: "consistent", P08: 4, P09: ["time"], P10: 3, P14: 4, P12: ["career", "freedom", "adventure", "love", "knowledge"], P13: "career",
    F01: ["career", "purpose"], F02: "skills", F03: ["leadership", "freedom", "travel"], F03T: "Engineering manager at a product company, ₹1 crore invested, and a year of travel planned.",
    F04: 3, F05: 2, F06: "time", F07: "5-10", F08: 4, F09: ["health", "freedom"], F10: 4, F12: "analytical",
  },
  // Rahul — freelancer with unpredictable income, card debt and no insurance.
  struggling_freelancer: {
    A01: "Rahul", A02: 26, A03: "male", A04S: "Maharashtra", A04C: "Pune", A05: "bachelors", A06: "parents", A07: "partly", A08: "2", A09: "no", A10: ["job", "money"],
    C01: "self", C02: "media", C02T: "Freelance video editor", C03: "1-3", C04: "independent", C16: "1-2", C18: 1, C19: "occasional", C20: "stops", C21: 2, C11: "down", C12: 2, C13: "51-60", C14: "often",
    C39: ["income", "stability", "independence"], C40: "income",
    M01: 38000, M05: 21000, M06: 9000, M09: 8000, M07: 6000, M10: "0", M14: "yes", M15: ["card", "bnpl"], M16: 180000, M17: 9000, M18: "24+", M19: "often", M20: "unsure", M22: "no", M24: "no", M25: 1,
    R01: "single", R03: "no", R11: 3, R12: "occasionally", R13: "1", R14: "not_really", R16: "often", R17: "moderate",
    W01: 3, W02: "always", W03: "always", W04: "often", W05: "rarely", W14: 4, W15: "6-12m", W16: "no", W07: 2, W09: 2, W11: "always", W13: "rarely",
    H01: "below", H02: 2, H03: "sometimes", H06: "1-2", H07: "very_inconsistent", H08: "5-6", H09: "rarely", H11: "daily", H12: "weekly", H05: "never", H14: "no", H19: ["energy", "sleep"],
    P01: 2, P03: "not_really", P04: 1, P06: "occasional", P08: 2, P09: ["money", "procrastination", "clarity"], P10: 1, P14: 2, P12: ["freedom", "independence", "creativity"], P13: "freedom",
    F01: ["finance", "mind", "career"], F02: "income", F03: ["freedom", "business"], F03T: "Running my own small video studio with steady clients and no credit card debt.",
    F04: 1, F05: 5, F06: "money", F07: "10-20", F08: 5, F09: ["freedom"], F10: 3, F13: "I feel like everyone my age is ahead of me.", F12: "direct",
  },
  // Priya — final-year student, no income.
  student: {
    A01: "Priya", A02: 21, A03: "female", A04S: "Uttar Pradesh", A04C: "Lucknow", A05: "school", A06: "parents", A07: "no", A09: "no", A10: ["none"],
    C01: "student", C02: "finance", C23: "ug", C24: 3, C25: 2, C26: "planning", C27: ["job", "skills", "clarity"], C12: 3,
    C39: ["stability", "income", "growth"], C40: "direction",
    M01: 0, M05: 3000, M09: 15000, M10: "0", M14: "yes", M15: ["education"], M16: 400000, M17: 0, M18: "8-12", M19: "never", M20: "no", M22: "no", M24: "no", M25: 2,
    R01: "single", R03: "no", R11: 5, R12: "daily", R13: "2-3", R14: "few", R16: "sometimes",
    W01: 6, W02: "sometimes", W03: "often", W04: "sometimes", W05: "sometimes", W14: 2, W15: "3-6m", W16: "no", W07: 3, W09: 3, W11: "often", W13: "occasionally",
    H01: "good", H02: 3, H03: "rarely", H06: "1-2", H07: "inconsistent", H08: "6-7", H09: "sometimes", H11: "never", H12: "never", H05: "occasional", H14: "no", H19: ["fitness", "sleep"],
    P01: 2, P03: "somewhat", P04: 3, P06: "occasional", P08: 3, P09: ["clarity", "fear"], P10: 3, P14: 3, P12: ["family", "career", "freedom", "knowledge"], P13: "career",
    F01: ["career", "purpose"], F02: "career_change", F03: ["freedom", "leadership"], F04: 2, F05: 4, F06: "direction", F07: "10-20", F08: 4, F09: ["family"], F10: 3, F12: "supportive",
  },
  // Mr Iyer — retired, pension plus savings, heart condition.
  retired: {
    A01: "Suresh", A02: 66, A03: "male", A04S: "Tamil Nadu", A04C: "Chennai", A05: "bachelors", A06: "partner", A07: "no", A09: "no", A10: ["none"],
    C01: "retired", C03: "15+", C33: "partly", C34: "multiple", C35: 3, C36: "sometimes",
    C39: ["stability", "meaning"], C40: "none",
    M01: 52000, M05: 34000, M06: 6000, M09: 900000, M10: "25-50L", M11: ["home", "gold"], M14: "no", M20: "no", M22: "personal", M24: "active", M25: 3,
    R01: "married", R04: "15+", R05: 5, R07: 4, R08: 4, R03: "yes", R09: "2", R10: "none", R11: 4, R12: "several", R13: "2-3", R14: "few", R16: "sometimes", R17: "no",
    W01: 7, W02: "rarely", W03: "sometimes", W04: "rarely", W05: "sometimes", W07: 4, W09: 3, W11: "rarely", W13: "several",
    H01: "average", H02: 3, H03: "often", H06: "5-6", H07: "balanced", H08: "6-7", H09: "sometimes", H11: "former", H12: "never", H05: "annual", H14: "yes", H15: ["cardio"], H15N: "hypertension", H16: "yes", H17: 3, H18: "yes", H19: ["mobility", "general"],
    P01: 3, P03: "somewhat", P04: 4, P06: "occasional", P08: 4, P09: ["health"], P10: 3, P14: 3, P12: ["family", "health", "peace", "spirituality"], P13: "helping",
    F01: ["health", "purpose"], F02: "health", F03: ["health", "family", "contribution"], F04: 3, F05: 2, F06: "health", F07: "5-10", F08: 3, F09: ["health", "family"], F10: 2, F12: "mix",
  },
};

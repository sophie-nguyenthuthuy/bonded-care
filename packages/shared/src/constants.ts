// per Luật BHXH 2024 hiệu lực 2025 — duplicated in apps/api/src/bhxh/bhxh.constants.ts
// for ergonomics on the API side (Prisma can't import this file cheaply), but kept
// in sync via a quick sanity test in trust-engine.

export const BHXH_2025 = {
  employee: {
    retirementBps: 800,
    medicalBps: 150,
    unemploymentBps: 100,
    totalBps: 1050,
  },
  employer: {
    retirementBps: 1750,
    medicalBps: 300,
    unemploymentBps: 100,
    occupationalRiskBps: 50,
    totalBps: 2200,
  },
  salaryFloorVnd: 4_960_000,
  salaryCeilingVnd: 46_800_000,
} as const;

export const TIMEZONE = 'Asia/Ho_Chi_Minh';
export const DEFAULT_CURRENCY = 'VND';

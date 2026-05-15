/**
 * Trust-score weighting. Pure data — no behavior — so it can be tweaked and
 * versioned without touching the calculator code path.
 *
 * Total maximum = 30 + 25 + 15 + 15 + 15 = 100.
 */
export const WEIGHTS = {
  kyc: 30,
  backgroundCheck: 25,
  certificationsPer: 5,
  certificationCap: 15,
  tenurePerMonth: 0.5,
  tenureCap: 15,
  ratingBoostMax: 15,
  ratingCountThreshold: 10,
} as const;

import { WEIGHTS } from './rules';

export interface TrustInputs {
  kycPassed: boolean;
  backgroundCheckClear: boolean;
  activeCertificationCount: number;
  tenureMonths: number;
  ratingAvg: number; // 0-5
  ratingCount: number;
}

/**
 * Computes a trust score in the range [0, 100] using a transparent additive model:
 *
 *   KYC               +30  (binary)
 *   Background check  +25  (binary)
 *   Certifications    +5 × count, capped at 15
 *   Tenure            +0.5 × months, capped at 15
 *   Rating boost      +(avg - 4) × 15, only if ratingCount ≥ 10; can be negative
 *
 * The boost can subtract from the score (down to the lower bound of 0) so that
 * a helper averaging 3.0 stars across many bookings cannot keep a high trust score
 * just because they have KYC + a background check.
 *
 * The formula is intentionally simple and auditable — see `WEIGHTS` to tune.
 */
export function computeTrustScore(input: TrustInputs): number {
  let score = 0;
  if (input.kycPassed) score += WEIGHTS.kyc;
  if (input.backgroundCheckClear) score += WEIGHTS.backgroundCheck;

  const certPts = Math.min(
    WEIGHTS.certificationCap,
    Math.max(0, Math.floor(input.activeCertificationCount)) * WEIGHTS.certificationsPer,
  );
  score += certPts;

  const tenurePts = Math.min(
    WEIGHTS.tenureCap,
    Math.max(0, input.tenureMonths) * WEIGHTS.tenurePerMonth,
  );
  score += tenurePts;

  if (input.ratingCount >= WEIGHTS.ratingCountThreshold) {
    const boost = (input.ratingAvg - 4) * WEIGHTS.ratingBoostMax;
    score += boost;
  }

  return Math.max(0, Math.min(100, Math.round(score)));
}

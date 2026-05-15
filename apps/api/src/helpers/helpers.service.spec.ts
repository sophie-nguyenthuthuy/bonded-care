import { describe, expect, it } from 'vitest';
import { computeTrustScore } from '@bonded-care/trust-engine';

/**
 * Smoke test that the API consumes the trust-engine the way the service does.
 * The exhaustive formula tests live in the trust-engine package itself.
 */
describe('helpers trust score consumption', () => {
  it('top-tier helper hits 100', () => {
    expect(
      computeTrustScore({
        kycPassed: true,
        backgroundCheckClear: true,
        activeCertificationCount: 5,
        tenureMonths: 60,
        ratingAvg: 5,
        ratingCount: 50,
      }),
    ).toBe(100);
  });

  it('bare-minimum helper is below 30', () => {
    expect(
      computeTrustScore({
        kycPassed: false,
        backgroundCheckClear: false,
        activeCertificationCount: 0,
        tenureMonths: 0,
        ratingAvg: 0,
        ratingCount: 0,
      }),
    ).toBe(0);
  });
});

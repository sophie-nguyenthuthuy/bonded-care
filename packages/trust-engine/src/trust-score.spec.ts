import { describe, expect, it } from 'vitest';
import { computeTrustScore } from './trust-score';

describe('computeTrustScore', () => {
  it('top-tier helper hits the 100 cap', () => {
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

  it('returns 0 for a brand-new helper with no verification', () => {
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

  it('KYC alone awards exactly 30', () => {
    expect(
      computeTrustScore({
        kycPassed: true,
        backgroundCheckClear: false,
        activeCertificationCount: 0,
        tenureMonths: 0,
        ratingAvg: 0,
        ratingCount: 0,
      }),
    ).toBe(30);
  });

  it('background-check-clear alone awards exactly 25', () => {
    expect(
      computeTrustScore({
        kycPassed: false,
        backgroundCheckClear: true,
        activeCertificationCount: 0,
        tenureMonths: 0,
        ratingAvg: 0,
        ratingCount: 0,
      }),
    ).toBe(25);
  });

  it('certifications cap at 15 points', () => {
    const five = computeTrustScore({
      kycPassed: false,
      backgroundCheckClear: false,
      activeCertificationCount: 5,
      tenureMonths: 0,
      ratingAvg: 0,
      ratingCount: 0,
    });
    const fifty = computeTrustScore({
      kycPassed: false,
      backgroundCheckClear: false,
      activeCertificationCount: 50,
      tenureMonths: 0,
      ratingAvg: 0,
      ratingCount: 0,
    });
    expect(five).toBe(15);
    expect(fifty).toBe(15);
  });

  it('tenure caps at 15 points (after 30 months)', () => {
    const thirty = computeTrustScore({
      kycPassed: false,
      backgroundCheckClear: false,
      activeCertificationCount: 0,
      tenureMonths: 30,
      ratingAvg: 0,
      ratingCount: 0,
    });
    const ten = computeTrustScore({
      kycPassed: false,
      backgroundCheckClear: false,
      activeCertificationCount: 0,
      tenureMonths: 10,
      ratingAvg: 0,
      ratingCount: 0,
    });
    expect(thirty).toBe(15);
    expect(ten).toBe(5);
  });

  it('rating boost requires ≥10 ratings before it counts', () => {
    const fewer = computeTrustScore({
      kycPassed: true,
      backgroundCheckClear: true,
      activeCertificationCount: 0,
      tenureMonths: 0,
      ratingAvg: 5,
      ratingCount: 9,
    });
    const more = computeTrustScore({
      kycPassed: true,
      backgroundCheckClear: true,
      activeCertificationCount: 0,
      tenureMonths: 0,
      ratingAvg: 5,
      ratingCount: 10,
    });
    expect(fewer).toBe(55); // 30 + 25
    expect(more).toBe(70); // 30 + 25 + 15
  });

  it('rating boost can subtract from the score', () => {
    const poor = computeTrustScore({
      kycPassed: true,
      backgroundCheckClear: true,
      activeCertificationCount: 0,
      tenureMonths: 0,
      ratingAvg: 3,
      ratingCount: 20,
    });
    expect(poor).toBe(40); // 55 - 15
  });

  it('never goes negative', () => {
    const ruined = computeTrustScore({
      kycPassed: false,
      backgroundCheckClear: false,
      activeCertificationCount: 0,
      tenureMonths: 0,
      ratingAvg: 1,
      ratingCount: 25,
    });
    expect(ruined).toBe(0);
  });
});

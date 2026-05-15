import { describe, expect, it } from 'vitest';
import {
  EMPLOYEE_TOTAL_BPS,
  EMPLOYER_TOTAL_BPS,
  SALARY_CEILING_VND,
  SALARY_FLOOR_VND,
  clampSalaryForBhxh,
  computeMonthlyContribution,
} from './bhxh.constants';

describe('bhxh contribution rates', () => {
  it('employee total is 10.5% (1050 bps)', () => {
    expect(EMPLOYEE_TOTAL_BPS).toBe(1050);
  });

  it('employer total is 22.0% (2200 bps)', () => {
    expect(EMPLOYER_TOTAL_BPS).toBe(2200);
  });
});

describe('clampSalaryForBhxh', () => {
  it('floors salary at the regional minimum wage', () => {
    expect(clampSalaryForBhxh(1_000_000)).toBe(SALARY_FLOOR_VND);
  });

  it('ceilings salary at 20x base wage', () => {
    expect(clampSalaryForBhxh(100_000_000)).toBe(SALARY_CEILING_VND);
  });

  it('passes through salaries inside the band, truncating fractions', () => {
    expect(clampSalaryForBhxh(10_000_000)).toBe(10_000_000);
    expect(clampSalaryForBhxh(10_000_000.9)).toBe(10_000_000);
  });

  it('rejects negative or non-finite salaries', () => {
    expect(() => clampSalaryForBhxh(-1)).toThrow();
    expect(() => clampSalaryForBhxh(Number.NaN)).toThrow();
    expect(() => clampSalaryForBhxh(Number.POSITIVE_INFINITY)).toThrow();
  });
});

describe('computeMonthlyContribution', () => {
  it('computes contributions on a 10M VND salary', () => {
    const c = computeMonthlyContribution(10_000_000);
    expect(c.baseSalaryVnd).toBe(10_000_000);
    expect(c.employeeVnd).toBe(1_050_000); // 10.5%
    expect(c.employerVnd).toBe(2_200_000); // 22.0%
    expect(c.totalVnd).toBe(3_250_000);
  });

  it('applies floor for under-minimum salaries', () => {
    const c = computeMonthlyContribution(2_000_000);
    expect(c.baseSalaryVnd).toBe(SALARY_FLOOR_VND);
  });

  it('applies ceiling for above-cap salaries', () => {
    const c = computeMonthlyContribution(200_000_000);
    expect(c.baseSalaryVnd).toBe(SALARY_CEILING_VND);
  });
});

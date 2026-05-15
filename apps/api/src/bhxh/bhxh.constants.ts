// per Luật BHXH 2024 hiệu lực 2025 — contribution schedule for household
// domestic workers (lao động giúp việc gia đình) under the platform employer.
//
// References:
//   - Luật Bảo hiểm xã hội số 41/2024/QH15.
//   - Quyết định 595/QĐ-BHXH (consolidated rates).
//   - Nghị định 145/2020/NĐ-CP for household worker scope.
//
// All rates expressed as basis-points (10000 = 100%) so we can do everything
// with integer arithmetic and never lose VND to floating-point rounding.

export const BPS_DENOMINATOR = 10_000;

export const EMPLOYEE_RATE_BPS = {
  retirement: 800, // 8.0% — quỹ hưu trí và tử tuất
  medical: 150, //    1.5% — bảo hiểm y tế
  unemployment: 100, // 1.0% — bảo hiểm thất nghiệp
} as const;

export const EMPLOYER_RATE_BPS = {
  retirement: 1750, //  17.5% — quỹ hưu trí và tử tuất
  medical: 300, //       3.0% — bảo hiểm y tế
  unemployment: 100, //  1.0% — bảo hiểm thất nghiệp
  occupationalRisk: 50, // 0.5% — quỹ tai nạn lao động, bệnh nghề nghiệp
} as const;

export const EMPLOYEE_TOTAL_BPS =
  EMPLOYEE_RATE_BPS.retirement + EMPLOYEE_RATE_BPS.medical + EMPLOYEE_RATE_BPS.unemployment;
//                                                                                = 1050 = 10.5%
export const EMPLOYER_TOTAL_BPS =
  EMPLOYER_RATE_BPS.retirement +
  EMPLOYER_RATE_BPS.medical +
  EMPLOYER_RATE_BPS.unemployment +
  EMPLOYER_RATE_BPS.occupationalRisk;
//                                                                                = 2200 = 22.0%

// Salary floors/ceilings used for BHXH base salary. Both move with the
// statutory minimum wage and the "mức lương cơ sở". The constants here are
// the figures applicable 2025-01-01; ops can update them via a single PR.

export const SALARY_FLOOR_VND = 4_960_000; // Region I minimum wage 2025.
export const SALARY_CEILING_VND = 46_800_000; // 20× mức lương cơ sở (2.34M × 20).

/**
 * Clamp a raw salary to the BHXH base-salary band [floor, ceiling].
 */
export function clampSalaryForBhxh(rawVnd: number): number {
  if (!Number.isFinite(rawVnd) || rawVnd < 0) {
    throw new Error('Salary must be a non-negative finite number');
  }
  if (rawVnd < SALARY_FLOOR_VND) return SALARY_FLOOR_VND;
  if (rawVnd > SALARY_CEILING_VND) return SALARY_CEILING_VND;
  return Math.trunc(rawVnd);
}

export interface BhxhContributionAmounts {
  baseSalaryVnd: number;
  employeeVnd: number;
  employerVnd: number;
  totalVnd: number;
}

/**
 * Compute employee/employer monthly contribution amounts in VND, applying
 * floor/ceiling clamping. All math is integer.
 */
export function computeMonthlyContribution(rawSalaryVnd: number): BhxhContributionAmounts {
  const baseSalaryVnd = clampSalaryForBhxh(rawSalaryVnd);
  const employeeVnd = Math.floor((baseSalaryVnd * EMPLOYEE_TOTAL_BPS) / BPS_DENOMINATOR);
  const employerVnd = Math.floor((baseSalaryVnd * EMPLOYER_TOTAL_BPS) / BPS_DENOMINATOR);
  return {
    baseSalaryVnd,
    employeeVnd,
    employerVnd,
    totalVnd: employeeVnd + employerVnd,
  };
}

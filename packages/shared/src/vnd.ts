/**
 * Helpers for rendering and parsing VND amounts. Money is always stored as Int.
 */

/** "1.234.000 ₫" */
export function formatVnd(amount: number): string {
  if (!Number.isFinite(amount)) return '—';
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
}

/** "1.234.000" — no currency suffix, useful for input fields. */
export function formatVndPlain(amount: number): string {
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(amount);
}

/** Parses a user-typed VND string (with separators) back to an integer VND. */
export function parseVnd(input: string): number {
  const digits = input.replace(/[^\d-]/g, '');
  if (!digits || digits === '-') return 0;
  return Math.trunc(Number(digits));
}

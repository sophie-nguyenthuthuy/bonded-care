import type { BookingStatus } from '@prisma/client';

/**
 * Allowed transitions for Booking.status.
 *
 *   DRAFT     ──▶ REQUESTED ──▶ MATCHING ──▶ CONFIRMED ──▶ IN_PROGRESS ──▶ COMPLETED
 *      │              │            │              │             │
 *      ▼              ▼            ▼              ▼             ▼
 *    CANCELLED    CANCELLED    CANCELLED      CANCELLED    DISPUTED
 *
 * Any transition not in this map is rejected by `assertTransition`.
 */
export const TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  DRAFT: ['REQUESTED', 'CANCELLED'],
  REQUESTED: ['MATCHING', 'CANCELLED'],
  MATCHING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETED', 'DISPUTED'],
  COMPLETED: [],
  CANCELLED: [],
  DISPUTED: ['COMPLETED', 'CANCELLED'],
};

export class InvalidBookingTransitionError extends Error {
  constructor(public from: BookingStatus, public to: BookingStatus) {
    super(`Invalid booking transition: ${from} -> ${to}`);
    this.name = 'InvalidBookingTransitionError';
  }
}

export function assertTransition(from: BookingStatus, to: BookingStatus): void {
  const allowed = TRANSITIONS[from] ?? [];
  if (!allowed.includes(to)) {
    throw new InvalidBookingTransitionError(from, to);
  }
}

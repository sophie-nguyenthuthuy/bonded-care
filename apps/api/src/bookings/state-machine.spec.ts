import { describe, expect, it } from 'vitest';
import { InvalidBookingTransitionError, assertTransition } from './state-machine';

describe('booking state machine', () => {
  it('accepts the happy path', () => {
    expect(() => assertTransition('DRAFT', 'REQUESTED')).not.toThrow();
    expect(() => assertTransition('REQUESTED', 'MATCHING')).not.toThrow();
    expect(() => assertTransition('MATCHING', 'CONFIRMED')).not.toThrow();
    expect(() => assertTransition('CONFIRMED', 'IN_PROGRESS')).not.toThrow();
    expect(() => assertTransition('IN_PROGRESS', 'COMPLETED')).not.toThrow();
  });

  it('allows CANCELLED before COMPLETED', () => {
    expect(() => assertTransition('CONFIRMED', 'CANCELLED')).not.toThrow();
  });

  it('rejects skipping states', () => {
    expect(() => assertTransition('DRAFT', 'CONFIRMED')).toThrow(InvalidBookingTransitionError);
    expect(() => assertTransition('REQUESTED', 'COMPLETED')).toThrow(InvalidBookingTransitionError);
  });

  it('rejects transitions out of terminal states', () => {
    expect(() => assertTransition('COMPLETED', 'IN_PROGRESS')).toThrow(InvalidBookingTransitionError);
    expect(() => assertTransition('CANCELLED', 'REQUESTED')).toThrow(InvalidBookingTransitionError);
  });

  it('rejects re-entering the same state', () => {
    expect(() => assertTransition('CONFIRMED', 'CONFIRMED')).toThrow(InvalidBookingTransitionError);
  });
});

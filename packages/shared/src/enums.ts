// Pure-TS mirrors of Prisma enums so client code can import them without
// pulling in @prisma/client. These must stay in sync with the schema.

export const Role = ['ADMIN', 'OPS', 'CUSTOMER', 'HELPER'] as const;
export type Role = (typeof Role)[number];

export const HelperStatus = [
  'DRAFT',
  'PENDING_REVIEW',
  'ACTIVE',
  'SUSPENDED',
  'OFFBOARDED',
] as const;
export type HelperStatus = (typeof HelperStatus)[number];

export const ServiceType = [
  'NANNY_FULLTIME',
  'NANNY_HOURLY',
  'HELPER_LIVE_IN',
  'HELPER_LIVE_OUT',
  'HELPER_HOURLY',
  'ELDERLY_CARE',
  'POSTPARTUM',
] as const;
export type ServiceType = (typeof ServiceType)[number];

export const BookingStatus = [
  'DRAFT',
  'REQUESTED',
  'MATCHING',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'DISPUTED',
] as const;
export type BookingStatus = (typeof BookingStatus)[number];

export const KycStatus = ['PENDING', 'PASSED', 'FAILED', 'EXPIRED'] as const;
export type KycStatus = (typeof KycStatus)[number];

export const IncidentSeverity = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;
export type IncidentSeverity = (typeof IncidentSeverity)[number];

export const PaymentStatus = ['PENDING', 'AUTHORIZED', 'CAPTURED', 'REFUNDED', 'FAILED'] as const;
export type PaymentStatus = (typeof PaymentStatus)[number];

export const SKILLS = [
  'INFANT_CARE',
  'CHILDCARE',
  'ELDER_CARE',
  'COOKING_VN',
  'COOKING_KOREAN',
  'COOKING_JAPANESE',
  'CLEANING',
  'LAUNDRY',
  'POSTPARTUM',
  'TUTORING',
] as const;
export type Skill = (typeof SKILLS)[number];

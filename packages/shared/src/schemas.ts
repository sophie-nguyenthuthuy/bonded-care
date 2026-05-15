import { z } from 'zod';
import {
  BookingStatus,
  HelperStatus,
  IncidentSeverity,
  PaymentStatus,
  Role,
  ServiceType,
} from './enums';

const VN_PHONE = /^(\+?84|0)(\d{9,10})$/;
const vndPositiveInt = z
  .number({ invalid_type_error: 'VND amount must be a number' })
  .int('VND amount must be an integer')
  .nonnegative('VND amount cannot be negative');

export const AuthResponseSchema = z.object({
  accessToken: z.string().min(10),
  refreshToken: z.string().min(10),
  expiresIn: z.number().int().positive(),
  user: z.object({
    id: z.string(),
    orgId: z.string(),
    role: z.enum(Role),
    email: z.string().email(),
  }),
});
export type AuthResponse = z.infer<typeof AuthResponseSchema>;

export const LoginSchema = z.object({
  email: z.string().email('Email không hợp lệ'),
  password: z.string().min(1, 'Mật khẩu không được để trống'),
});
export type LoginInput = z.infer<typeof LoginSchema>;

export const RegisterSchema = z.object({
  organizationName: z.string().min(2, 'Tên tổ chức quá ngắn'),
  fullName: z.string().min(2, 'Họ tên quá ngắn'),
  email: z.string().email('Email không hợp lệ'),
  password: z.string().min(8, 'Mật khẩu tối thiểu 8 ký tự'),
  phone: z.string().regex(VN_PHONE, 'Số điện thoại Việt Nam không hợp lệ').optional(),
});
export type RegisterInput = z.infer<typeof RegisterSchema>;

export const HelperDTOSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  status: z.enum(HelperStatus),
  trustScore: z.number().int().min(0).max(100),
  hourlyRateVnd: vndPositiveInt,
  ratingAvg: z.number().min(0).max(5),
  ratingCount: z.number().int().nonnegative(),
  skills: z.array(z.string()),
  languages: z.array(z.string()),
});
export type HelperDTO = z.infer<typeof HelperDTOSchema>;

export const BookingDTOSchema = z.object({
  id: z.string(),
  serviceType: z.enum(ServiceType),
  startAt: z.string().datetime(),
  endAt: z.string().datetime().nullable(),
  status: z.enum(BookingStatus),
  totalPriceVnd: vndPositiveInt,
});
export type BookingDTO = z.infer<typeof BookingDTOSchema>;

export const IncidentDTOSchema = z.object({
  id: z.string(),
  severity: z.enum(IncidentSeverity),
  description: z.string(),
  createdAt: z.string().datetime(),
});
export type IncidentDTO = z.infer<typeof IncidentDTOSchema>;

export const PaymentDTOSchema = z.object({
  id: z.string(),
  amountVnd: vndPositiveInt,
  status: z.enum(PaymentStatus),
});
export type PaymentDTO = z.infer<typeof PaymentDTOSchema>;

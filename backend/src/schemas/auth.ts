import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string()
    .email('Invalid email address')
    .transform((s) => s.trim().toLowerCase()),

  password: z.string().min(8, 'Password must be at least 8 characters'),

  firstName: z.string().min(2, 'First name must be at least 2 characters'),
  lastName: z.string().optional(),

  phone: z.string().min(7).optional(),
});

export const loginSchema = z.object({
  email: z.string()
    .email('Invalid email address')
    .transform((s) => s.trim().toLowerCase()),

  password: z.string().min(1, 'Password is required'),
});

export const refreshTokenSchema = z.object({
  refresh_token: z.string().min(1),
});

export const updateProfileSchema = z.object({
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  postalCode: z.string().optional(),
  country: z.string().optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
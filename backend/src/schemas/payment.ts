import { z } from 'zod';

export const createPaymentSchema = z.object({
  orderId: z.string().length(24),
  amount: z.number().min(0),
  currency: z.string().optional(),
  method: z.enum(['razorpay', 'stripe', 'cod']),
});

export const verifyPaymentSchema = z.object({
  razorpay_payment_id: z.string().min(1),
  razorpay_order_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>;

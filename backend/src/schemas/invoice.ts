import { z } from 'zod';

export const generateInvoiceSchema = z.object({
  orderId: z.string().length(24),
});

export type GenerateInvoiceInput = z.infer<typeof generateInvoiceSchema>;

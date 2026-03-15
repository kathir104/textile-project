
import { z } from 'zod';

export const addToCartSchema = z.object({
  productId: z.string().length(24),
  quantity: z.number().min(1, 'Quantity must be at least 1'),
  price: z.number().min(0),
  // Variant support
  variantColor: z.string().optional(),
  variantColorCode: z.string().optional(),
  variantId: z.string().length(24).optional(),
  // Optional customization data (front end sends as part of body)
  customization: z
    .object({
      material: z.string().optional(),
      color: z.string().optional(),
      designFileName: z.string().optional(),
    })
    .optional(),
});

export const updateCartSchema = z.object({
  quantity: z.number().min(1, 'Quantity must be at least 1'),
});

export type AddToCartInput = z.infer<typeof addToCartSchema>;
export type UpdateCartInput = z.infer<typeof updateCartSchema>;


import { z } from 'zod';

export const likeProductSchema = z.object({
  productId: z.string().length(24),
});

export type LikeProductInput = z.infer<typeof likeProductSchema>;

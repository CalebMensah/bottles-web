import { z } from 'zod';

export const initializeOrderSchema = z.object({
  items: z
    .array(
      z.object({
        variant_id: z.string().uuid(),
        quantity: z.number().int().positive().max(500),
      })
    )
    .min(1)
    .max(50),
  customer_name: z.string().trim().min(1).max(200).optional(),
  customer_email: z.string().trim().email(),
  customer_phone: z.string().trim().max(20).optional(),
});

export const offlineOrderSchema = z.object({
  items: z
    .array(
      z.object({
        variant_id: z.string().uuid(),
        quantity: z.number().int().positive().max(500),
      })
    )
    .min(1)
    .max(50),
  payment_method: z.enum(['cash', 'mobile_money', 'card']),
  customer_name: z.string().trim().max(200).optional(),
  customer_phone: z.string().trim().max(20).optional(),
});

export const cancelOrderSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});

export const refundOrderSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});
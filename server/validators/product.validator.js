import { z } from 'zod';

const variantInputSchema = z.object({
  size_label: z.string().trim().min(1).max(50),
  sku: z.string().trim().min(1).max(50),
  price: z.number().nonnegative(),
  stock_quantity: z.number().int().nonnegative().optional(),
  low_stock_threshold: z.number().int().nonnegative().optional(),
});

// Used for multipart/form-data requests, where non-file fields arrive as strings
// and `variants` arrives as a JSON string that gets parsed before validation.
export const createProductSchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).optional().or(z.literal('')),
  variants: z.array(variantInputSchema).min(1).max(20),
});

export const updateProductSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(2000).optional(),
  is_active: z.boolean().optional(),
  remove_image_ids: z.array(z.string().uuid()).optional(),
});

export const createVariantSchema = z.object({
  product_id: z.string().uuid(),
  size_label: z.string().trim().min(1).max(50),
  sku: z.string().trim().min(1).max(50),
  price: z.number().nonnegative(),
  stock_quantity: z.number().int().nonnegative().optional(),
  low_stock_threshold: z.number().int().nonnegative().optional(),
});

export const updateVariantSchema = z.object({
  size_label: z.string().trim().min(1).max(50).optional(),
  sku: z.string().trim().min(1).max(50).optional(),
  price: z.number().nonnegative().optional(),
  low_stock_threshold: z.number().int().nonnegative().optional(),
  is_active: z.boolean().optional(),
});

export const adjustStockSchema = z.object({
  change_amount: z.number().int().refine((v) => v !== 0, 'change_amount cannot be zero'),
  reason: z.enum(['restock', 'correction', 'damage']),
  notes: z.string().trim().max(500).optional(),
});

export const searchProductsSchema = z.object({
  q: z.string().trim().min(2).max(100),
});
// server/validators/report.validator.js
import { z } from 'zod';

export const stockMovementsReportSchema = z.object({
  staff_id: z.string().uuid().optional(),
  reason: z.enum(['sale', 'restock', 'correction', 'damage', 'return']).optional(),
  variant_id: z.string().uuid().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
});

export const salesSummarySchema = z.object({
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
});
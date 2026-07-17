import { z } from 'zod';

export const setStaffActiveStatusSchema = z.object({
  is_active: z.boolean(),
});

export const updateStaffRoleSchema = z.object({
  role: z.enum(['staff', 'admin']),
});
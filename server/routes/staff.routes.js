import express from 'express';
import { getAllStaff, setStaffActiveStatus, updateStaffRole } from '../controllers/staff.controller.js';
import { verifyAuth, requireStaff, requireAdmin } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { setStaffActiveStatusSchema, updateStaffRoleSchema } from '../validators/staff.validator.js';

const router = express.Router();

router.get('/', verifyAuth, requireStaff, requireAdmin, getAllStaff);
router.patch(
  '/:id/status',
  verifyAuth,
  requireStaff,
  requireAdmin,
  validate(setStaffActiveStatusSchema),
  setStaffActiveStatus
);
router.patch(
  '/:id/role',
  verifyAuth,
  requireStaff,
  requireAdmin,
  validate(updateStaffRoleSchema),
  updateStaffRole
);

export default router;
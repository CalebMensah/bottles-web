import express from 'express';
import {
  getStockMovementsReport,
  getSalesSummary,
  getDashboardSummary,
} from '../controllers/report.controller.js';
import { verifyAuth, requireStaff, requireAdmin } from '../middleware/auth.middleware.js';
//import { validateQuery } from '../middleware/validate.middleware.js';
import { stockMovementsReportSchema, salesSummarySchema } from '../validators/report.validator.js';

const router = express.Router();

// All reporting is admin-only — this is the visibility staff shouldn't have into
// each other's numbers or shop-wide revenue.
router.get('/dashboard', verifyAuth, requireStaff, requireAdmin, getDashboardSummary);
router.get(
  '/stock-movements',
  verifyAuth,
  requireStaff,
  requireAdmin,
  getStockMovementsReport
);
router.get(
  '/sales-summary',
  verifyAuth,
  requireStaff,
  requireAdmin,
  getSalesSummary
);

export default router;
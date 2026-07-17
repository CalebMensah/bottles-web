import express from 'express';
import {
  createVariant,
  updateVariant,
  deleteVariant,
  adjustStock,
  getLowStock,
  getStockHistory,
} from '../controllers/variant.controller.js';
import { verifyAuth, requireStaff } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  createVariantSchema,
  updateVariantSchema,
  adjustStockSchema,
} from '../validators/product.validator.js';

const router = express.Router();

// NOTE: /low-stock must be registered BEFORE /:id/stock-history,
// otherwise Express matches "low-stock" as an :id param.
router.get('/low-stock', verifyAuth, requireStaff, getLowStock);

router.post('/', verifyAuth, requireStaff, validate(createVariantSchema), createVariant);
router.put('/:id', verifyAuth, requireStaff, validate(updateVariantSchema), updateVariant);
router.delete('/:id', verifyAuth, requireStaff, deleteVariant);
router.patch('/:id/stock', verifyAuth, requireStaff, validate(adjustStockSchema), adjustStock);
router.get('/:id/stock-history', verifyAuth, requireStaff, getStockHistory);

export default router;

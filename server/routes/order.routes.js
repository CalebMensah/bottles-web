import express from 'express';
import {
  createOfflineOrder,
  initializeOnlineOrder,
  paystackWebhook,
  getOrderByReference,
  getOrders,
  getOrderById,
  cancelOrder,
  refundOrder
} from '../controllers/order.controller.js';
import { verifyAuth, requireStaff, requireAdmin } from '../middleware/auth.middleware.js';
import { checkoutLimiter } from '../middleware/rateLimiter.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { initializeOrderSchema, offlineOrderSchema, refundOrderSchema, cancelOrderSchema } from '../validators/order.validator.js';

const router = express.Router();

// Public - customer checkout and payment confirmation
// NOTE: the webhook route itself is mounted separately in server/index.js
// because it needs raw body parsing before express.json() runs.
router.post(
  '/online/initialize',
  checkoutLimiter,
  validate(initializeOrderSchema),
  initializeOnlineOrder
);
router.get('/reference/:reference', getOrderByReference);

// Staff only
router.post('/offline', verifyAuth, requireStaff, validate(offlineOrderSchema), createOfflineOrder);
router.get('/', getOrders);
router.get('/:id', verifyAuth, requireStaff, getOrderById);

router.patch(
  '/:id/cancel',
  verifyAuth,
  requireStaff,
  requireAdmin,
  validate(cancelOrderSchema),
  cancelOrder
);
router.post(
  '/:id/refund',
  verifyAuth,
  requireStaff,
  requireAdmin,
  validate(refundOrderSchema),
  refundOrder
);

export { paystackWebhook };
export default router;

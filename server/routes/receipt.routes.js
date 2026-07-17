import express from 'express';
import { getReceiptAdmin, getReceiptByReference } from '../controllers/receipt.controller.js';
import { verifyAuth, requireStaff } from '../middleware/auth.middleware.js';

const router = express.Router();

router.get('/order/:id', verifyAuth, requireStaff, getReceiptAdmin);
router.get('/reference/:reference', getReceiptByReference); // public - customer's own receipt

export default router;
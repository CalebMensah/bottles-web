import express from 'express';
import { login, registerStaff, getMe, logout } from '../controllers/auth.controller.js';
import { verifyAuth, requireStaff, requireAdmin } from '../middleware/auth.middleware.js';
import { authLimiter } from '../middleware/rateLimiter.middleware.js';

const router = express.Router();

router.post('/login', authLimiter, login);
router.post('/logout', logout);
router.get('/me', verifyAuth, requireStaff, getMe);
router.post('/register-staff', verifyAuth, requireStaff, requireAdmin, registerStaff);

export default router;

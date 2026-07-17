import dotenv from 'dotenv';
dotenv.config();

import { validateEnv } from './utils/validateEnv.js';
validateEnv(); // fail fast if required secrets are missing, before accepting any traffic

import express from 'express';
import cors from 'cors';

import { logger } from './utils/logger.js';
import { generalLimiter } from './middleware/rateLimiter.middleware.js';
import { enforceHttps } from './middleware/httpsOnly.middleware.js';

import authRoutes from './routes/auth.routes.js';
import productRoutes from './routes/product.routes.js';
import variantRoutes from './routes/variant.routes.js';
import orderRoutes, { paystackWebhook } from './routes/order.routes.js';
import receiptRoutes from './routes/receipt.routes.js';
import staffRoutes from './routes/staff.routes.js';
import reportRoutes from './routes/report.routes.js';

import { startExpireOrdersJob } from './jobs/expireOrders.js';

const app = express();

app.use(enforceHttps);

// CORS locked to your actual frontend domain(s) - comma-separate multiple in .env if needed
const allowedOrigins = process.env.FRONTEND_URL?.split(',') || []

app.use(
  cors({
    origin: process.env.NODE_ENV === 'production' 
      ? allowedOrigins  // use whitelist in prod
      : true,           // allow all in dev
    credentials: true,
  })
)

app.use(generalLimiter);

// The Paystack webhook needs the RAW body (not JSON-parsed) to verify the signature,
// so it's registered here, before express.json() runs on everything else.
app.use('/api/orders/webhook/paystack', express.raw({ type: 'application/json', limit: '100kb' }));
app.post('/api/orders/webhook/paystack', (req, res, next) => {
  req.rawBody = req.body;
  try {
    req.body = JSON.parse(req.body.toString());
  } catch {
    return res.status(400).json({ error: 'Invalid JSON payload' });
  }
  next();
}, paystackWebhook);

app.use(express.json({ limit: '100kb' }));

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/variants', variantRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/receipts', receiptRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/reports', reportRoutes);

// Centralized error handler - catches anything thrown/passed via next(err)
// and avoids leaking raw internals to the client in production.
app.use((err, req, res, next) => {
  logger.error({ err }, 'Unhandled error');

  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({ error: 'Origin not allowed' });
  }

  const isProd = process.env.NODE_ENV === 'production';
  res.status(err.status || 500).json({
    error: isProd ? 'Internal server error' : err.message,
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
  startExpireOrdersJob();
});

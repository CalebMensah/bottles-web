import cron from 'node-cron';
import { supabaseAdmin } from '../db/supabaseClient.js';
import { logger } from '../utils/logger.js';

export const startExpireOrdersJob = () => {
  // Every 10 minutes
  cron.schedule('*/10 * * * *', async () => {
    const { data, error } = await supabaseAdmin.rpc('expire_stale_orders');

    if (error) {
      logger.error({ err: error }, 'Failed to expire stale orders');
    } else if (data > 0) {
      logger.info({ count: data }, 'Expired stale pending orders');
    }
  });
};

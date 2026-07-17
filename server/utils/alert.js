import { logger } from './logger.js';

// Use for anything a human needs to see immediately in production
// (e.g. payment confirmed but order couldn't be finalized, refund failures).
export const alertCritical = async (message, context = {}) => {
  logger.error({ ...context, alert: true }, message);

  if (process.env.SLACK_WEBHOOK_URL) {
    try {
      await fetch(process.env.SLACK_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: ` *CRITICAL*: ${message}\n${JSON.stringify(context)}`,
        }),
      });
    } catch (err) {
      logger.error({ err }, 'Failed to send Slack alert');
    }
  }
};

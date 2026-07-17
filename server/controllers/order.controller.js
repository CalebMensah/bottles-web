import crypto from 'crypto';
import { supabaseAdmin } from '../db/supabaseClient.js';
import { initializePaystackTransaction, refundPaystackTransaction } from '../services/paystack.service.js';
import { logger } from '../utils/logger.js';
import { alertCritical } from '../utils/alert.js';

// Staff: record a sale that happened in person
export const createOfflineOrder = async (req, res) => {
  const { items, payment_method, customer_name, customer_phone } = req.body;

  const { data: orderId, error } = await supabaseAdmin.rpc('create_offline_order', {
    p_items: items,
    p_payment_method: payment_method,
    p_customer_name: customer_name || null,
    p_customer_phone: customer_phone || null,
    p_served_by: req.staffProfile.id,
  });

  if (error) {
    // Insufficient stock or invalid variant errors raised in the SQL function surface here
    return res.status(400).json({ error: error.message });
  }

  const { data: order, error: fetchError } = await supabaseAdmin
    .from('orders')
    .select('*, order_items(*)')
    .eq('id', orderId)
    .single();

  if (fetchError) return res.status(500).json({ error: fetchError.message });

  logger.info({ orderId, servedBy: req.staffProfile.id }, 'Offline order recorded');
  res.status(201).json(order);
};


// Public: customer initiates checkout
export const initializeOnlineOrder = async (req, res) => {
  const { items, customer_name, customer_email, customer_phone } = req.body;

  // Step 1: create the pending order with server-verified prices
  const { data: orderResult, error } = await supabaseAdmin
    .rpc('create_online_order', {
      p_items: items,
      p_customer_name: customer_name || null,
      p_customer_email: customer_email,
      p_customer_phone: customer_phone || null,
    })
    .single();

  if (error) return res.status(400).json({ error: error.message });

  // Step 2: ask Paystack for a payment link, using the order_number as the reference
  try {
    const paystackData = await initializePaystackTransaction({
      email: customer_email,
      amount: orderResult.total,
      reference: orderResult.order_number,
      callback_url: `${process.env.FRONTEND_URL}/order-confirmation`,
    });

    await supabaseAdmin
      .from('orders')
      .update({ paystack_reference: paystackData.reference })
      .eq('id', orderResult.order_id);

    logger.info({ orderId: orderResult.order_id }, 'Online order initialized');

    res.status(201).json({
      order_id: orderResult.order_id,
      order_number: orderResult.order_number,
      total: orderResult.total,
      authorization_url: paystackData.authorization_url,
    });
  } catch (paystackError) {
    // Order exists as 'pending' but payment init failed - mark it failed
    await supabaseAdmin.from('orders').update({ status: 'failed' }).eq('id', orderResult.order_id);
    logger.error({ err: paystackError, orderId: orderResult.order_id }, 'Paystack initialization failed');
    res.status(502).json({ error: `Payment initialization failed: ${paystackError.message}` });
  }
};

// Public (called by Paystack): payment webhook
export const paystackWebhook = async (req, res) => {
  const signature = req.headers['x-paystack-signature'];
  const hash = crypto
    .createHmac('sha512', process.env.PAYSTACK_SECRET_KEY)
    .update(req.rawBody)
    .digest('hex');

  if (hash !== signature) {
    logger.warn('Webhook signature mismatch - rejected');
    return res.status(401).json({ error: 'Invalid signature' });
  }

  const event = req.body;

  // Dedup: Paystack retries webhooks, so guard against reprocessing the same event
  const eventId = event.data?.id?.toString() || `${event.data?.reference}-${event.event}`;

  const { error: dedupError } = await supabaseAdmin
    .from('processed_webhook_events')
    .insert({ event_id: eventId });

  if (dedupError) {
    logger.info({ eventId }, 'Duplicate webhook event, skipping');
    return res.status(200).json({ received: true });
  }

  if (event.event === 'charge.success') {
    const reference = event.data.reference;
    const paidAmount = event.data.amount / 100; // convert kobo back to base currency

    const { data: order, error: findError } = await supabaseAdmin
      .from('orders')
      .select('id, status, total')
      .eq('paystack_reference', reference)
      .single();

    if (findError || !order) {
      logger.error({ reference }, 'Webhook: no matching order found');
      return res.status(200).json({ received: true }); // still ack to Paystack
    }

    try {
      await supabaseAdmin.rpc('confirm_online_payment', {
        p_order_id: order.id,
        p_paystack_reference: reference,
        p_paid_amount: paidAmount,
      });

      logger.info({ orderId: order.id, reference }, 'Payment confirmed, order marked paid');
    } catch (confirmError) {
      // Payment succeeded on Paystack's side but we couldn't finalize the order
      // (stock ran out, amount mismatch, etc.) - this needs a refund and human attention
      await supabaseAdmin.from('orders').update({ status: 'failed' }).eq('id', order.id);

      try {
        refundPaystackTransaction(reference, order.total)
          .then(() => {
            alertCritical('Order failed post-payment - refund issued automatically', {
              order_id: order.id,
              reference,
              error: confirmError.message,
            });
          })
          .catch((refundError) => {
            alertCritical(
              'Order failed post-payment AND automatic refund failed - manual action required',
              {
                order_id: order.id,
                reference,
                confirmError: confirmError.message,
                refundError: refundError.message,
              }
            );
          });
      } catch (syncError) {
        await alertCritical('Unexpected error triggering refund', {
          order_id: order.id,
          reference,
          error: syncError.message,
        });
      }
    }
  }

  // Always return 200 quickly so Paystack doesn't keep retrying
  res.status(200).json({ received: true });
};

// Public: let the frontend check order status after redirect back from Paystack
export const getOrderByReference = async (req, res) => {
  const { reference } = req.params;

  const { data, error } = await supabaseAdmin
    .from('orders')
    .select('order_number, status, total, order_items(*)')
    .eq('paystack_reference', reference)
    .single();

  if (error) return res.status(404).json({ error: 'Order not found' });
  res.json(data);
};

// Staff: list all orders (both channels), with optional filters
export const getOrders = async (req, res) => {
  const { channel, status } = req.query;

  let query = supabaseAdmin
    .from('orders')
    .select('*, order_items(*)')
    .order('created_at', { ascending: false });

  if (channel) query = query.eq('channel', channel);
  if (status) query = query.eq('status', status);

  const { data, error } = await query;

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
};

// Staff: get a single order by id
export const getOrderById = async (req, res) => {
  const { id } = req.params;

  const { data, error } = await supabaseAdmin
    .from('orders')
    .select('*, order_items(*), staff_profiles(full_name)')
    .eq('id', id)
    .single();

  if (error) return res.status(404).json({ error: 'Order not found' });
  res.json(data);
};


// Admin: manually cancel an order (restores stock if it was already paid)
export const cancelOrder = async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;

  const { error } = await supabaseAdmin.rpc('cancel_order', {
    p_order_id: id,
    p_reason: reason || null,
    p_cancelled_by: req.staffProfile.id,
  });

  if (error) return res.status(400).json({ error: error.message });

  const { data: order, error: fetchError } = await supabaseAdmin
    .from('orders')
    .select('*, order_items(*)')
    .eq('id', id)
    .single();

  if (fetchError) return res.status(500).json({ error: fetchError.message });

  logger.info({ orderId: id, reason, cancelledBy: req.staffProfile.id }, 'Order cancelled');
  res.json(order);
};

// Admin: refund a paid order — reverses the Paystack payment, restores stock,
// marks the order refunded. Only works for online orders (Paystack-paid).
export const refundOrder = async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;

  const { data: order, error: findError } = await supabaseAdmin
    .from('orders')
    .select('id, status, channel, total, paystack_reference')
    .eq('id', id)
    .single();

  if (findError || !order) return res.status(404).json({ error: 'Order not found' });

  if (order.status !== 'paid') {
    return res.status(400).json({ error: `Cannot refund an order with status '${order.status}'` });
  }

  if (order.channel !== 'online' || !order.paystack_reference) {
    return res.status(400).json({
      error: 'This order has no Paystack payment to refund. For offline sales, handle the cash refund manually and use the cancel endpoint to restore stock.',
    });
  }

  try {
    await refundPaystackTransaction(order.paystack_reference, order.total);
  } catch (paystackError) {
    logger.error({ err: paystackError, orderId: id }, 'Paystack refund request failed');
    return res.status(502).json({ error: `Refund failed at Paystack: ${paystackError.message}` });
  }

  // Restore stock and mark refunded, same underlying logic as cancel but a distinct status
  const { error: restoreError } = await supabaseAdmin.rpc('cancel_order', {
    p_order_id: id,
    p_reason: reason || 'Refund issued',
    p_cancelled_by: req.staffProfile.id,
  });

  if (restoreError) {
    // Paystack refund succeeded but our stock restoration failed - needs manual attention
    await alertCritical('Paystack refund succeeded but stock restoration failed', {
      order_id: id,
      error: restoreError.message,
    });
    return res.status(500).json({
      error: 'Refund was processed by Paystack, but stock restoration failed. This has been flagged for manual review.',
    });
  }

  // Distinguish "refunded" from "cancelled" - update status explicitly
  const { data: refundedOrder, error: updateError } = await supabaseAdmin
    .from('orders')
    .update({ status: 'refunded' })
    .eq('id', id)
    .select('*, order_items(*)')
    .single();

  if (updateError) return res.status(500).json({ error: updateError.message });

  logger.info({ orderId: id, refundedBy: req.staffProfile.id }, 'Order refunded');
  res.json(refundedOrder);
};
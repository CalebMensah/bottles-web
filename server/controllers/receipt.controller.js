import { supabaseAdmin } from '../db/supabaseClient.js';
import { generateReceiptPdf } from '../services/receipt.service.js';
import { logger } from '../utils/logger.js';

// Staff: generate/reprint a receipt for any order (online or offline)
export const getReceiptAdmin = async (req, res) => {
  const { id } = req.params;

  const order = await fetchOrderForReceipt(id);
  if (!order) return res.status(404).json({ error: 'Order not found' });

  if (order.status !== 'paid') {
    return res.status(400).json({ error: `Cannot generate receipt for an order with status '${order.status}'` });
  }

  const pdfBuffer = await generateReceiptPdf(order);

  logger.info({ orderId: id, requestedBy: req.staffProfile.id }, 'Receipt generated (admin)');

  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `inline; filename="receipt-${order.order_number}.pdf"`,
  });
  res.send(pdfBuffer);
};

// Public: customer downloads their own receipt using the Paystack reference
// (this is the only "identity" a guest checkout customer has - no login required)
export const getReceiptByReference = async (req, res) => {
  const { reference } = req.params;

  const { data: orderMatch, error: findError } = await supabaseAdmin
    .from('orders')
    .select('id')
    .eq('paystack_reference', reference)
    .single();

  if (findError || !orderMatch) return res.status(404).json({ error: 'Order not found' });

  const order = await fetchOrderForReceipt(orderMatch.id);

  if (order.status !== 'paid') {
    return res.status(400).json({ error: 'Receipt is only available for paid orders' });
  }

  const pdfBuffer = await generateReceiptPdf(order);

  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `inline; filename="receipt-${order.order_number}.pdf"`,
  });
  res.send(pdfBuffer);
};

// Shared helper - fetches an order with everything the receipt template needs
const fetchOrderForReceipt = async (orderId) => {
  const { data, error } = await supabaseAdmin
    .from('orders')
    .select('*, order_items(*), staff_profiles(full_name)')
    .eq('id', orderId)
    .single();

  if (error || !data) return null;

  return {
    ...data,
    served_by_name: data.staff_profiles?.full_name || null,
  };
};
import { supabaseAdmin } from '../db/supabaseClient.js';
import { logger } from '../utils/logger.js';

// Staff: create a variant for an existing product
export const createVariant = async (req, res) => {
  const { product_id, size_label, sku, price, stock_quantity, low_stock_threshold } = req.body;

  // Always create with zero stock - adjust_stock is the single source of truth
  const { data: variant, error } = await supabaseAdmin
    .from('product_variants')
    .insert({
      product_id,
      size_label,
      sku,
      price,
      stock_quantity: 0,
      low_stock_threshold: low_stock_threshold ?? 5,
    })
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });

  if (stock_quantity && stock_quantity > 0) {
    const { error: stockError } = await supabaseAdmin.rpc('adjust_stock', {
      p_variant_id: variant.id,
      p_change_amount: stock_quantity,
      p_reason: 'restock',
      p_notes: 'Initial stock on variant creation',
      p_created_by: req.staffProfile.id,
    });

    if (stockError) return res.status(500).json({ error: stockError.message });

    const { data: updatedVariant } = await supabaseAdmin
      .from('product_variants')
      .select('*')
      .eq('id', variant.id)
      .single();

    logger.info({ variantId: variant.id, createdBy: req.staffProfile.id }, 'Variant created');
    return res.status(201).json(updatedVariant);
  }

  res.status(201).json(variant);
};

// Staff: update variant details (price, labels, thresholds - NOT stock, use /stock endpoint)
export const updateVariant = async (req, res) => {
  const { id } = req.params;
  const { size_label, sku, price, low_stock_threshold, is_active } = req.body || {};

  const updates = {};
  if (size_label !== undefined) updates.size_label = size_label;
  if (sku !== undefined) updates.sku = sku;
  if (price !== undefined) updates.price = price;
  if (low_stock_threshold !== undefined) updates.low_stock_threshold = low_stock_threshold;
  if (is_active !== undefined) updates.is_active = is_active;

  const { data, error } = await supabaseAdmin
    .from('product_variants')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
};

// Staff: delete a variant
export const deleteVariant = async (req, res) => {
  const { id } = req.params;

  const { error } = await supabaseAdmin.from('product_variants').delete().eq('id', id);

  if (error) return res.status(500).json({ error: error.message });
  res.json({ message: 'Variant deleted' });
};

// Staff: manually adjust stock (restock, correction, damage) - the ONLY way stock
// should change outside of a sale
export const adjustStock = async (req, res) => {
  const { id } = req.params;
  const { change_amount, reason, notes } = req.body;

  const { error } = await supabaseAdmin.rpc('adjust_stock', {
    p_variant_id: id,
    p_change_amount: change_amount,
    p_reason: reason,
    p_notes: notes || null,
    p_created_by: req.staffProfile.id,
  });

  if (error) return res.status(500).json({ error: error.message });

  const { data: updatedVariant, error: fetchError } = await supabaseAdmin
    .from('product_variants')
    .select('*')
    .eq('id', id)
    .single();

  if (fetchError) return res.status(500).json({ error: fetchError.message });

  logger.info(
    { variantId: id, change_amount, reason, adjustedBy: req.staffProfile.id },
    'Stock manually adjusted'
  );

  res.json({ message: 'Stock adjusted', variant: updatedVariant });
};

// Staff: view variants at or below their low stock threshold
export const getLowStock = async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('low_stock_variants')
    .select('id, sku, size_label, stock_quantity, low_stock_threshold, products(name)');

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
};

// Staff: view stock movement history for a variant
export const getStockHistory = async (req, res) => {
  const { id } = req.params;

  const { data, error } = await supabaseAdmin
    .from('stock_movements')
    .select('*, staff_profiles(full_name)')
    .eq('variant_id', id)
    .order('created_at', { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
};

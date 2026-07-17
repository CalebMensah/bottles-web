import { supabaseAdmin } from '../db/supabaseClient.js';

// Admin: all stock movements across all staff, filterable — the core anti-theft audit view.
// Unlike the per-variant history staff can see, this spans every variant and every staff member.
export const getStockMovementsReport = async (req, res) => {
  const { staff_id, reason, from, to, variant_id } = req.query;

  let query = supabaseAdmin
    .from('stock_movements')
    .select(`
      id, change_amount, reason, notes, created_at,
      order_id,
      staff_profiles (id, full_name),
      product_variants (id, sku, size_label, products(name))
    `)
    .order('created_at', { ascending: false });

  if (staff_id) query = query.eq('created_by', staff_id);
  if (reason) query = query.eq('reason', reason);
  if (variant_id) query = query.eq('variant_id', variant_id);
  if (from) query = query.gte('created_at', from);
  if (to) query = query.lte('created_at', to);

  const { data, error } = await query.limit(500);

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
};

// Admin: revenue summary — by day, by channel, by staff member
export const getSalesSummary = async (req, res) => {
  const { from, to } = req.query;

  let query = supabaseAdmin
    .from('orders')
    .select('id, channel, status, total, served_by, created_at, staff_profiles(full_name)')
    .eq('status', 'paid');

  if (from) query = query.gte('created_at', from);
  if (to) query = query.lte('created_at', to);

  const { data: orders, error } = await query;

  if (error) return res.status(500).json({ error: error.message });

  // Aggregate in JS since this is a small-medium dataset per query window;
  // move to a SQL view/materialized aggregate later if order volume grows large.
  const summary = {
    total_revenue: 0,
    total_orders: orders.length,
    by_channel: { online: { revenue: 0, count: 0 }, offline: { revenue: 0, count: 0 } },
    by_staff: {},
  };

  for (const order of orders) {
    summary.total_revenue += Number(order.total);
    summary.by_channel[order.channel].revenue += Number(order.total);
    summary.by_channel[order.channel].count += 1;

    if (order.served_by) {
      const key = order.served_by;
      if (!summary.by_staff[key]) {
        summary.by_staff[key] = {
          staff_name: order.staff_profiles?.full_name || 'Unknown',
          revenue: 0,
          order_count: 0,
        };
      }
      summary.by_staff[key].revenue += Number(order.total);
      summary.by_staff[key].order_count += 1;
    }
  }

  res.json(summary);
};

// Admin: at-a-glance dashboard numbers
export const getDashboardSummary = async (req, res) => {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [todayOrders, pendingOrders, lowStock, totalProducts] = await Promise.all([
    supabaseAdmin
      .from('orders')
      .select('total', { count: 'exact' })
      .eq('status', 'paid')
      .gte('created_at', todayStart.toISOString()),
    supabaseAdmin
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending'),
    supabaseAdmin
      .from('product_variants')
      .select('id', { count: 'exact', head: true })
      .filter('stock_quantity', 'lte', 'low_stock_threshold'),
    supabaseAdmin
      .from('products')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true),
  ]);

  const todayRevenue = (todayOrders.data || []).reduce((sum, o) => sum + Number(o.total), 0);

  res.json({
    today_revenue: todayRevenue,
    today_order_count: todayOrders.count || 0,
    pending_orders: pendingOrders.count || 0,
    low_stock_variants: lowStock.count || 0,
    active_products: totalProducts.count || 0,
  });
};
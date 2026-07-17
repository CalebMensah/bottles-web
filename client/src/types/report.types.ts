export interface DashboardSummary {
  today_revenue: number;
  today_order_count: number;
  pending_orders: number;
  low_stock_variants: number;
  active_products: number;
}

export interface SalesChannelBreakdown {
  revenue: number;
  count: number;
}

export interface SalesStaffBreakdown {
  staff_name: string;
  revenue: number;
  order_count: number;
}

export interface SalesSummary {
  total_revenue: number;
  total_orders: number;
  by_channel: {
    online: SalesChannelBreakdown;
    offline: SalesChannelBreakdown;
  };
  by_staff: Record<string, SalesStaffBreakdown>;
}

export interface StockMovementReportRow {
  id: string;
  change_amount: number;
  reason: string;
  notes: string | null;
  created_at: string;
  order_id: string | null;
  staff_profiles: { id: string; full_name: string } | null;
  product_variants: {
    id: string;
    sku: string;
    size_label: string;
    products: { name: string } | null;
  } | null;
}

export interface StockMovementFilters {
  staff_id?: string;
  reason?: string;
  from?: string;
  to?: string;
  variant_id?: string;
}
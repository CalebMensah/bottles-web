export type StockAdjustmentReason = 'restock' | 'correction' | 'damage' | 'return';

export interface LowStockVariant {
  id: string;
  sku: string;
  size_label: string;
  stock_quantity: number;
  low_stock_threshold: number;
  products: { name: string } | null;
}

export interface StockMovement {
  id: string;
  variant_id: string;
  change_amount: number;
  reason: string;
  notes: string | null;
  created_at: string;
  staff_profiles: { full_name: string } | null;
}
export type OrderChannel = 'online' | 'offline';
export type OrderStatus = 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded';

export interface OrderItem {
  id: string;
  variant_id: string;
  product_name: string;
  size_label: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface Order {
  id: string;
  order_number: string;
  channel: OrderChannel;
  status: OrderStatus;
  payment_method: string | null;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  total: number;
  paystack_reference: string | null;
  created_at: string;
  order_items: OrderItem[];
  staff_profiles?: { full_name: string } | null;
}

export interface CreateOfflineOrderPayload {
  items: { variant_id: string; quantity: number }[];
  payment_method: string;
  customer_name?: string;
  customer_phone?: string;
}
import { apiClient } from '../lib/apiClient';

export interface InitializeOrderPayload {
  items: { variant_id: string; quantity: number }[];
  customer_name?: string;
  customer_email: string;
  customer_phone?: string;
}

export interface InitializeOrderResponse {
  order_id: string;
  order_number: string;
  total: number;
  authorization_url: string;
}

export async function initializeOnlineOrder(
  payload: InitializeOrderPayload
): Promise<InitializeOrderResponse> {
  const { data } = await apiClient.post<InitializeOrderResponse>('/orders/online/initialize', payload);
  return data;
}

export interface OrderByReference {
  order_number: string;
  status: 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded';
  total: number;
  order_items: {
    id: string;
    product_name: string;
    size_label: string;
    quantity: number;
    unit_price: number;
    line_total: number;
  }[];
}

export async function getOrderByReference(reference: string): Promise<OrderByReference> {
  const { data } = await apiClient.get<OrderByReference>(`/orders/reference/${reference}`);
  return data;
}
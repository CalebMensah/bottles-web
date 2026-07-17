import { apiClient } from '../lib/apiClient';
import type { Order, CreateOfflineOrderPayload, OrderChannel, OrderStatus } from '../types/order.types.ts';

export async function getOrders(filters?: { channel?: OrderChannel; status?: OrderStatus }): Promise<Order[]> {
  const { data } = await apiClient.get<Order[]>('/orders', { params: filters });
  return data;
}

export async function getOrderById(id: string): Promise<Order> {
  const { data } = await apiClient.get<Order>(`/orders/${id}`);
  return data;
}

export async function createOfflineOrder(payload: CreateOfflineOrderPayload): Promise<Order> {
  const { data } = await apiClient.post<Order>('/orders/offline', payload);
  return data;
}

export async function cancelOrder(id: string, reason: string): Promise<Order> {
  const { data } = await apiClient.patch<Order>(`/orders/${id}/cancel`, { reason });
  return data;
}

export async function refundOrder(id: string, reason: string): Promise<Order> {
  const { data } = await apiClient.post<Order>(`/orders/${id}/refund`, { reason });
  return data;
}
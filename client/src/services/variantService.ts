import { apiClient } from '../lib/apiClient';
import type { ProductVariant } from '../types/product.types';
import type { LowStockVariant, StockMovement } from '../types/variant.types';

export async function getLowStockVariants(): Promise<LowStockVariant[]> {
  const { data } = await apiClient.get<LowStockVariant[]>('/variants/low-stock');
  return data;
}

export async function getStockHistory(variantId: string): Promise<StockMovement[]> {
  const { data } = await apiClient.get<StockMovement[]>(`/variants/${variantId}/stock-history`);
  return data;
}

export async function createVariant(payload: {
  product_id: string;
  size_label: string;
  sku: string;
  price: number;
  stock_quantity: number;
  low_stock_threshold: number;
}): Promise<ProductVariant> {
  const { data } = await apiClient.post<ProductVariant>('/variants', payload);
  return data;
}

export async function updateVariant(
  id: string,
  payload: Partial<{
    size_label: string;
    sku: string;
    price: number;
    low_stock_threshold: number;
    is_active: boolean;
  }>
): Promise<ProductVariant> {
  const { data } = await apiClient.put<ProductVariant>(`/variants/${id}`, payload);
  return data;
}

export async function deleteVariant(id: string): Promise<void> {
  await apiClient.delete(`/variants/${id}`);
}

export async function adjustStock(
  id: string,
  payload: { change_amount: number; reason: string; notes?: string }
): Promise<ProductVariant> {
  const { data } = await apiClient.patch<{ message: string; variant: ProductVariant }>(
    `/variants/${id}/stock`,
    payload
  );
  return data.variant;
}
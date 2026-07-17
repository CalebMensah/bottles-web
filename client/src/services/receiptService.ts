import { apiClient } from '../lib/apiClient';

export async function fetchReceiptPdfBlob(orderId: string): Promise<Blob> {
  const { data } = await apiClient.get(`/receipts/order/${orderId}`, {
    responseType: 'blob',
  });
  return data;
}
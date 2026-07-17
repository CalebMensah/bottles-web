import { apiClient } from '../lib/apiClient';

export async function fetchPublicReceiptPdfBlob(reference: string): Promise<Blob> {
  const { data } = await apiClient.get(`/receipts/reference/${reference}`, {
    responseType: 'blob',
  });
  return data;
}
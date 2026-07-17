import { useState } from 'react';
import { fetchReceiptPdfBlob } from '../services/receiptService';
import { normalizeApiError } from '../lib/apiClient';

export function useReceiptViewer() {
  const [loadingOrderId, setLoadingOrderId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function viewReceipt(orderId: string) {
    setLoadingOrderId(orderId);
    setError(null);
    try {
      const blob = await fetchReceiptPdfBlob(orderId);
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
      // Revoke after a delay rather than immediately — the new tab needs
      // time to actually load the blob URL before it's invalidated.
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setLoadingOrderId(null);
    }
  }

  return { viewReceipt, loadingOrderId, error };
}
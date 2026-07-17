import { FormEvent, useState } from 'react';
import { Search, FileText, Package } from 'lucide-react';
import { getOrderByReference, type OrderByReference } from '../../services/checkoutService';
import { fetchPublicReceiptPdfBlob } from '../../services/publicReceiptService';
import { normalizeApiError } from '../../lib/apiClient';

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
  paid: { label: 'Paid', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  pending: { label: 'Pending', className: 'bg-amber-50 text-amber-700 ring-amber-200' },
  failed: { label: 'Failed', className: 'bg-red-50 text-red-700 ring-red-200' },
  cancelled: { label: 'Cancelled', className: 'bg-stone-100 text-stone-600 ring-stone-200' },
  refunded: { label: 'Refunded', className: 'bg-stone-100 text-stone-600 ring-stone-200' },
};

export default function OrderLookupPage() {
  const [reference, setReference] = useState('');
  const [order, setOrder] = useState<OrderByReference | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingReceipt, setIsLoadingReceipt] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  async function handleSearch(e: FormEvent) {
    e.preventDefault();
    if (!reference.trim()) return;

    setIsSearching(true);
    setError(null);
    setOrder(null);
    setHasSearched(true);
    try {
      const data = await getOrderByReference(reference.trim());
      setOrder(data);
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setIsSearching(false);
    }
  }

  async function handleViewReceipt() {
    if (!reference.trim()) return;
    setIsLoadingReceipt(true);
    setError(null);
    try {
      const blob = await fetchPublicReceiptPdfBlob(reference.trim());
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setIsLoadingReceipt(false);
    }
  }

  const statusInfo = order ? STATUS_LABELS[order.status] : null;

  return (
    <div className="mx-auto max-w-xl px-6 py-16">
      <div className="text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-700/10">
          <Package className="h-5 w-5 text-teal-800" strokeWidth={1.75} />
        </div>
        <h1 className="mt-4 font-serif text-[26px] font-medium text-stone-900">Track your order</h1>
        <p className="mt-2 text-[14px] text-stone-500">
          Enter the payment reference from your confirmation email to check your order status.
        </p>
      </div>

      <form onSubmit={handleSearch} className="mt-8 flex flex-col gap-2 sm:flex-row">
        <input
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          placeholder="e.g. payment reference"
          className="flex-1 rounded-full border border-stone-300 bg-white px-4 py-2.5 text-[14px] text-stone-900 placeholder:text-stone-400 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
        />
        <button
          type="submit"
          disabled={isSearching || !reference.trim()}
          className="flex items-center justify-center gap-1.5 rounded-full bg-teal-700 px-5 py-2.5 text-[14px] font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Search className="h-[15px] w-[15px]" strokeWidth={2} />
          {isSearching ? 'Searching…' : 'Search'}
        </button>
      </form>

      {error && (
        <div className="mt-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-center text-[13.5px] text-red-700">
          {error}
        </div>
      )}

      {hasSearched && !isSearching && !error && !order && (
        <p className="mt-6 text-center text-[13.5px] text-stone-500">No order found for that reference.</p>
      )}

      {order && statusInfo && (
        <div className="mt-8 rounded-lg border border-stone-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[13px] text-stone-500">Order</p>
              <p className="text-[16px] font-medium text-stone-900">{order.order_number}</p>
            </div>
            <span className={`inline-flex items-center rounded-full px-3 py-1 text-[12px] font-medium ring-1 ${statusInfo.className}`}>
              {statusInfo.label}
            </span>
          </div>

          <div className="mt-5 divide-y divide-stone-100">
            {order.order_items.map((item) => (
              <div key={item.id} className="flex items-center justify-between py-2.5 text-[13.5px]">
                <div>
                  <p className="text-stone-800">{item.product_name}</p>
                  <p className="text-stone-500">{item.size_label} × {item.quantity}</p>
                </div>
                <span className="font-medium text-stone-800">GHS {item.line_total.toFixed(2)}</span>
              </div>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-stone-200 pt-3">
            <span className="text-[14px] font-medium text-stone-800">Total</span>
            <span className="text-[16px] font-semibold text-stone-900">GHS {order.total.toFixed(2)}</span>
          </div>

          {order.status === 'paid' && (
            <button
              onClick={handleViewReceipt}
              disabled={isLoadingReceipt}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-full border border-stone-300 py-2.5 text-[13.5px] font-medium text-stone-700 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FileText className="h-[15px] w-[15px]" strokeWidth={2} />
              {isLoadingReceipt ? 'Opening receipt…' : 'View receipt'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
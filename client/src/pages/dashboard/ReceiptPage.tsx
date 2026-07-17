import { useEffect, useState, useCallback } from 'react';
import { FileText } from 'lucide-react';
import { getOrders } from '../../services/orderService';
import { normalizeApiError } from '../../lib/apiClient';
import { useReceiptViewer } from '../../hooks/useReceiptViewer.ts';
import type { Order } from '../../types/order.types';

export default function ReceiptsPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const { viewReceipt, loadingOrderId, error: receiptError } = useReceiptViewer();

  const loadOrders = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      // Receipts only exist for paid orders — filter server-side.
      const data = await getOrders({ status: 'paid' });
      setOrders(data);
    } catch (err) {
      setLoadError(normalizeApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const filteredOrders = search.trim()
    ? orders.filter(
        (o) =>
          o.order_number.toLowerCase().includes(search.trim().toLowerCase()) ||
          o.customer_name?.toLowerCase().includes(search.trim().toLowerCase())
      )
    : orders;

  return (
    <div className="p-8">
      <div>
        <h1 className="text-[20px] font-medium text-slate-900">Receipts</h1>
        <p className="mt-1 text-[13.5px] text-slate-500">
          View and reprint receipts for paid orders.
        </p>
      </div>

      <div className="mt-5">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by order number or customer…"
          className="w-full max-w-sm rounded-md border border-slate-300 bg-white px-3 py-2 text-[13.5px] text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
        />
      </div>

      {receiptError && (
        <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700">
          {receiptError}
        </div>
      )}

      <div className="mt-4 overflow-hidden rounded-lg border border-slate-200">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-teal-600" />
          </div>
        ) : loadError ? (
          <div className="px-6 py-10 text-center">
            <p className="text-[13.5px] text-red-600">{loadError}</p>
            <button onClick={loadOrders} className="mt-3 text-[13px] font-medium text-teal-700 hover:text-teal-800">
              Try again
            </button>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="px-6 py-14 text-center text-[13.5px] text-slate-500">
            {search ? 'No matching paid orders.' : 'No paid orders yet.'}
          </div>
        ) : (
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="px-5 py-3 text-[11.5px] font-medium uppercase tracking-wide text-slate-500">Order</th>
                <th className="px-5 py-3 text-[11.5px] font-medium uppercase tracking-wide text-slate-500">Customer</th>
                <th className="px-5 py-3 text-[11.5px] font-medium uppercase tracking-wide text-slate-500">Channel</th>
                <th className="px-5 py-3 text-[11.5px] font-medium uppercase tracking-wide text-slate-500">Total</th>
                <th className="px-5 py-3 text-[11.5px] font-medium uppercase tracking-wide text-slate-500">Date</th>
                <th className="px-5 py-3 text-[11.5px] font-medium uppercase tracking-wide text-slate-500 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((order) => {
                const isLoadingThis = loadingOrderId === order.id;
                return (
                  <tr key={order.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60">
                    <td className="px-5 py-3.5 text-[13.5px] font-medium text-slate-800">{order.order_number}</td>
                    <td className="px-5 py-3.5 text-[13px] text-slate-500">{order.customer_name || '—'}</td>
                    <td className="px-5 py-3.5 text-[13px] capitalize text-slate-600">{order.channel}</td>
                    <td className="px-5 py-3.5 text-[13px] text-slate-700">GHS {order.total.toFixed(2)}</td>
                    <td className="px-5 py-3.5 text-[12.5px] text-slate-500">
                      {new Date(order.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => viewReceipt(order.id)}
                        disabled={isLoadingThis}
                        className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12.5px] font-medium text-teal-700 hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <FileText className="h-[14px] w-[14px]" strokeWidth={2} />
                        {isLoadingThis ? 'Opening…' : 'View receipt'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
import { useEffect, useState, useCallback } from 'react';
import { Plus } from 'lucide-react';
import { getOrders } from '../../services/orderService';
import { normalizeApiError } from '../../lib/apiClient';
import { CreateOfflineOrderModal } from '../../components/orders/CreateOfflineOrderModal.tsx';
import { OrderDetailModal } from '../../components/orders/OrderDetailModal';
import type { Order, OrderChannel, OrderStatus } from '../../types/order.types.ts';

const STATUS_STYLES: Record<string, string> = {
  paid: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  failed: 'bg-red-50 text-red-700 ring-red-200',
  cancelled: 'bg-slate-100 text-slate-500 ring-slate-200',
  refunded: 'bg-slate-100 text-slate-500 ring-slate-200',
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [channelFilter, setChannelFilter] = useState<OrderChannel | ''>('');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const loadOrders = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await getOrders({
        channel: channelFilter || undefined,
        status: statusFilter || undefined,
      });
      setOrders(data);
    } catch (err) {
      setLoadError(normalizeApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, [channelFilter, statusFilter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  function handleOrderUpdated(updated: Order) {
    setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    setSelectedOrder(updated);
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[20px] font-medium text-slate-900">Orders</h1>
          <p className="mt-1 text-[13.5px] text-slate-500">Online and in-person sales.</p>
        </div>
        <button
          onClick={() => setIsCreateOpen(true)}
          className="flex items-center gap-1.5 rounded-md bg-teal-600 px-3.5 py-2 text-[13.5px] font-medium text-white hover:bg-teal-700"
        >
          <Plus className="h-[15px] w-[15px]" strokeWidth={2} />
          Record offline sale
        </button>
      </div>

      <div className="mt-5 flex gap-2">
        <select
          value={channelFilter}
          onChange={(e) => setChannelFilter(e.target.value as OrderChannel | '')}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-[13px] text-slate-700 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
        >
          <option value="">All channels</option>
          <option value="online">Online</option>
          <option value="offline">Offline</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as OrderStatus | '')}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-[13px] text-slate-700 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
          <option value="failed">Failed</option>
          <option value="cancelled">Cancelled</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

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
        ) : orders.length === 0 ? (
          <div className="px-6 py-14 text-center text-[13.5px] text-slate-500">No orders found.</div>
        ) : (
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="px-5 py-3 text-[11.5px] font-medium uppercase tracking-wide text-slate-500">Order</th>
                <th className="px-5 py-3 text-[11.5px] font-medium uppercase tracking-wide text-slate-500">Customer</th>
                <th className="px-5 py-3 text-[11.5px] font-medium uppercase tracking-wide text-slate-500">Channel</th>
                <th className="px-5 py-3 text-[11.5px] font-medium uppercase tracking-wide text-slate-500">Total</th>
                <th className="px-5 py-3 text-[11.5px] font-medium uppercase tracking-wide text-slate-500">Status</th>
                <th className="px-5 py-3 text-[11.5px] font-medium uppercase tracking-wide text-slate-500">Date</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr
                  key={order.id}
                  onClick={() => setSelectedOrder(order)}
                  className="cursor-pointer border-b border-slate-100 last:border-0 hover:bg-slate-50/60"
                >
                  <td className="px-5 py-3.5 text-[13.5px] font-medium text-slate-800">{order.order_number}</td>
                  <td className="px-5 py-3.5 text-[13px] text-slate-500">{order.customer_name || '—'}</td>
                  <td className="px-5 py-3.5 text-[13px] capitalize text-slate-600">{order.channel}</td>
                  <td className="px-5 py-3.5 text-[13px] text-slate-700">GHS {order.total.toFixed(2)}</td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11.5px] font-medium capitalize ring-1 ${STATUS_STYLES[order.status] ?? 'bg-slate-100 text-slate-500 ring-slate-200'}`}>
                      {order.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-[12.5px] text-slate-500">
                    {new Date(order.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {isCreateOpen && (
        <CreateOfflineOrderModal
          onClose={() => setIsCreateOpen(false)}
          onCreated={(order) => setOrders((prev) => [order, ...prev])}
        />
      )}

      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onUpdated={handleOrderUpdated}
        />
      )}
    </div>
  );
}
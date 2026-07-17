import { useState } from 'react';
import { X, FileText } from 'lucide-react';
import { cancelOrder, refundOrder } from '../../services/orderService';
import { normalizeApiError } from '../../lib/apiClient';
import { useIsAdmin } from '../../hooks/useIsAdmin';
import { useReceiptViewer } from '../../hooks/useReceiptViewer';
import type { Order } from '../../types/order.types';

interface OrderDetailModalProps {
  order: Order;
  onClose: () => void;
  onUpdated: (order: Order) => void;
}

const STATUS_STYLES: Record<string, string> = {
  paid: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  failed: 'bg-red-50 text-red-700 ring-red-200',
  cancelled: 'bg-slate-100 text-slate-500 ring-slate-200',
  refunded: 'bg-slate-100 text-slate-500 ring-slate-200',
};

export function OrderDetailModal({ order, onClose, onUpdated }: OrderDetailModalProps) {
  const isAdmin = useIsAdmin();
  const { viewReceipt, loadingOrderId } = useReceiptViewer();
  const [action, setAction] = useState<'cancel' | 'refund' | null>(null);
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canCancel = isAdmin && ['pending', 'paid'].includes(order.status);
  const canRefund = isAdmin && order.status === 'paid' && order.channel === 'online';
  const isLoadingReceipt = loadingOrderId === order.id;

  async function handleConfirmAction() {
    if (!action) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const updated = action === 'cancel' ? await cancelOrder(order.id, reason.trim()) : await refundOrder(order.id, reason.trim());
      onUpdated(updated);
      setAction(null);
      setReason('');
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4">
      <div className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-lg border border-slate-200 bg-white shadow-xl shadow-slate-900/10">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-[16px] font-medium text-slate-900">{order.order_number}</h2>
            <p className="mt-0.5 text-[12.5px] text-slate-500">
              {new Date(order.created_at).toLocaleString()}
            </p>
          </div>
          <button onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Close">
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11.5px] font-medium capitalize ring-1 ${STATUS_STYLES[order.status] ?? 'bg-slate-100 text-slate-500 ring-slate-200'}`}>
              {order.status}
            </span>
            <span className="text-[12px] capitalize text-slate-500">{order.channel}</span>
            {order.payment_method && (
              <span className="text-[12px] capitalize text-slate-400">· {order.payment_method.replace('_', ' ')}</span>
            )}
          </div>

          {order.status === 'paid' && (
            <button
              onClick={() => viewReceipt(order.id)}
              disabled={isLoadingReceipt}
              className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-1.5 text-[12.5px] font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FileText className="h-[14px] w-[14px]" strokeWidth={2} />
              {isLoadingReceipt ? 'Opening…' : 'View receipt'}
            </button>
          )}

          {(order.customer_name || order.customer_phone || order.customer_email) && (
            <div className="mt-4 rounded-md bg-slate-50 px-3.5 py-3 text-[13px]">
              {order.customer_name && <p className="text-slate-700">{order.customer_name}</p>}
              {order.customer_phone && <p className="text-slate-500">{order.customer_phone}</p>}
              {order.customer_email && <p className="text-slate-500">{order.customer_email}</p>}
            </div>
          )}

          <div className="mt-4 divide-y divide-slate-100">
            {order.order_items.map((item) => (
              <div key={item.id} className="flex items-center justify-between py-2.5 text-[13px]">
                <div>
                  <p className="font-medium text-slate-800">{item.product_name}</p>
                  <p className="text-slate-500">{item.size_label} · {item.quantity} × GHS {Number(item.unit_price).toFixed(2)}</p>
                </div>
                <span className="font-medium text-slate-700">GHS {Number(item.line_total).toFixed(2)}</span>
              </div>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3 text-[14px]">
            <span className="font-medium text-slate-700">Total</span>
            <span className="font-medium text-slate-900">GHS {Number(order.total).toFixed(2)}</span>
          </div>

          {order.staff_profiles?.full_name && (
            <p className="mt-3 text-[12px] text-slate-400">Served by {order.staff_profiles.full_name}</p>
          )}

          {(canCancel || canRefund) && (
            <div className="mt-5 border-t border-slate-200 pt-4">
              {action ? (
                <div>
                  {error && (
                    <div className="mb-3 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700">
                      {error}
                    </div>
                  )}
                  <label className="block text-[12.5px] font-medium text-slate-600">
                    Reason for {action === 'cancel' ? 'cancellation' : 'refund'} (optional)
                  </label>
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={2}
                    disabled={isSubmitting}
                    className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13.5px] text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 disabled:opacity-60"
                  />
                  <div className="mt-3 flex justify-end gap-2">
                    <button
                      onClick={() => { setAction(null); setReason(''); setError(null); }}
                      disabled={isSubmitting}
                      className="rounded-md px-3.5 py-2 text-[13px] font-medium text-slate-500 hover:bg-slate-100 disabled:opacity-60"
                    >
                      Back
                    </button>
                    <button
                      onClick={handleConfirmAction}
                      disabled={isSubmitting}
                      className="rounded-md bg-red-600 px-3.5 py-2 text-[13px] font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isSubmitting ? 'Processing…' : `Confirm ${action}`}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex gap-2">
                  {canCancel && (
                    <button
                      onClick={() => setAction('cancel')}
                      className="rounded-md border border-slate-300 px-3.5 py-2 text-[13px] font-medium text-slate-600 hover:bg-slate-50"
                    >
                      Cancel order
                    </button>
                  )}
                  {canRefund && (
                    <button
                      onClick={() => setAction('refund')}
                      className="rounded-md bg-red-600 px-3.5 py-2 text-[13px] font-medium text-white hover:bg-red-700"
                    >
                      Refund order
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
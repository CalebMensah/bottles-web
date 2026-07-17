import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, X, Clock } from 'lucide-react';
import { getOrderByReference, type OrderByReference } from '../../services/checkoutService';
import { useCart } from '../../context/CartContext';
import { normalizeApiError } from '../../lib/apiClient';

export default function OrderConfirmationPage() {
  const [searchParams] = useSearchParams();
  const { clearCart } = useCart();

  const [order, setOrder] = useState<OrderByReference | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Paystack appends both `reference` and `trxref` on redirect — they're
  // identical, but which one is present can vary by integration method.
  const reference = searchParams.get('reference') || searchParams.get('trxref');

  useEffect(() => {
    if (!reference) {
      setError('No order reference found.');
      setIsLoading(false);
      return;
    }

    let attempts = 0;
    let cancelled = false;

    // The Paystack webhook confirms payment asynchronously — it may not have
    // landed yet by the time the customer is redirected back. Poll briefly
    // for a status change before giving up and showing "pending".
    async function poll() {
      try {
        const data = await getOrderByReference(reference!);
        if (cancelled) return;

        if (data.status === 'paid' || data.status === 'failed' || attempts >= 5) {
          setOrder(data);
          setIsLoading(false);
          if (data.status === 'paid') clearCart();
          return;
        }

        attempts += 1;
        setTimeout(poll, 2000);
      } catch (err) {
        if (!cancelled) {
          setError(normalizeApiError(err).message);
          setIsLoading(false);
        }
      }
    }

    poll();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reference]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-32 text-center">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-stone-200 border-t-teal-700" />
        <p className="mt-4 text-[14px] text-stone-500">Confirming your payment…</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-lg px-6 py-24 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50">
          <X className="h-6 w-6 text-red-500" strokeWidth={2} />
        </div>
        <h1 className="mt-5 font-serif text-[22px] font-medium text-stone-900">We couldn't find that order</h1>
        <p className="mt-2 text-[14px] text-stone-500">{error ?? 'Please check your email for order confirmation, or contact us.'}</p>
        <Link to="/" className="mt-6 inline-block rounded-full bg-teal-700 px-6 py-3 text-[14px] font-medium text-white hover:bg-teal-800">
          Back to home
        </Link>
      </div>
    );
  }

  const statusConfig = {
    paid: { icon: Check, color: 'emerald', title: 'Payment successful', message: "Thanks for your order! We're getting it ready." },
    pending: { icon: Clock, color: 'amber', title: 'Payment pending', message: "We're still confirming your payment. This can take a minute — refresh if it doesn't update." },
    failed: { icon: X, color: 'red', title: 'Payment failed', message: 'Your payment could not be completed. No charge was made.' },
    cancelled: { icon: X, color: 'red', title: 'Order cancelled', message: 'This order was cancelled.' },
    refunded: { icon: Check, color: 'stone', title: 'Order refunded', message: 'This order has been refunded.' },
  }[order.status];

  const Icon = statusConfig.icon;

  return (
    <div className="mx-auto max-w-lg px-6 py-20">
      <div className="text-center">
        <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-${statusConfig.color}-50`}>
          <Icon className={`h-6 w-6 text-${statusConfig.color}-600`} strokeWidth={2} />
        </div>
        <h1 className="mt-5 font-serif text-[22px] font-medium text-stone-900">{statusConfig.title}</h1>
        <p className="mt-2 text-[14px] text-stone-500">{statusConfig.message}</p>
        <p className="mt-1 text-[13px] text-stone-400">Order {order.order_number}</p>
      </div>

      {order.status === 'paid' && (
        <div className="mt-8 rounded-lg border border-stone-200 bg-white p-6">
          <div className="divide-y divide-stone-100">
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
        </div>
      )}

      <Link
        to="/products"
        className="mt-8 block rounded-full border border-stone-300 py-3 text-center text-[14px] font-medium text-stone-700 hover:bg-stone-50"
      >
        Continue shopping
      </Link>
    </div>
  );
}
import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { initializeOnlineOrder } from '../../services/checkoutService';
import { normalizeApiError } from '../../lib/apiClient';

export default function CheckoutPage() {
  const { items, totalPrice } = useCart();
  const navigate = useNavigate();

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string }>({});

  function validate(): boolean {
    const errors: { email?: string } = {};
    if (!customerEmail.trim()) {
      errors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      errors.email = 'Enter a valid email address';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!validate()) return;
    if (items.length === 0) return;

    setIsSubmitting(true);
    try {
      const result = await initializeOnlineOrder({
        items: items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity })),
        customer_name: customerName.trim() || undefined,
        customer_email: customerEmail.trim(),
        customer_phone: customerPhone.trim() || undefined,
      });

      // Cart is intentionally NOT cleared here — only once payment is
      // confirmed on the order-confirmation page. If the customer abandons
      // the Paystack page, their cart should still be waiting for them.
      window.location.href = result.authorization_url;
    } catch (err) {
      setError(normalizeApiError(err).message);
      setIsSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-24 text-center">
        <p className="text-[14px] text-stone-600">Your cart is empty.</p>
        <Link to="/products" className="mt-3 inline-block text-[13.5px] font-medium text-teal-700 hover:text-teal-800">
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="font-serif text-[28px] font-medium text-stone-900">Checkout</h1>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[1fr,320px]">
        {/* Contact form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700">
              {error}
            </div>
          )}

          <div>
            <h2 className="text-[14.5px] font-medium text-stone-800">Contact details</h2>
            <p className="mt-1 text-[13px] text-stone-500">We'll send your receipt and order updates here.</p>
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-stone-600">Full name</label>
            <input
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              disabled={isSubmitting}
              className="mt-1.5 w-full rounded-md border border-stone-300 bg-white px-3 py-2.5 text-[14px] text-stone-900 placeholder:text-stone-400 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 disabled:opacity-60"
              placeholder="Ama Owusu"
            />
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-stone-600">Email</label>
            <input
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              disabled={isSubmitting}
              className={`mt-1.5 w-full rounded-md border bg-white px-3 py-2.5 text-[14px] text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-1 disabled:opacity-60 ${
                fieldErrors.email
                  ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
                  : 'border-stone-300 focus:border-teal-600 focus:ring-teal-600'
              }`}
              placeholder="ama@email.com"
            />
            {fieldErrors.email && <p className="mt-1 text-[12px] text-red-600">{fieldErrors.email}</p>}
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-stone-600">Phone (optional)</label>
            <input
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              disabled={isSubmitting}
              className="mt-1.5 w-full rounded-md border border-stone-300 bg-white px-3 py-2.5 text-[14px] text-stone-900 placeholder:text-stone-400 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 disabled:opacity-60"
              placeholder="024 000 0000"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-teal-700 py-3.5 text-[14.5px] font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting && (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            )}
            {isSubmitting ? 'Redirecting to payment…' : `Pay GHS ${totalPrice.toFixed(2)}`}
          </button>

          <p className="text-center text-[12px] text-stone-400">
            You'll be redirected to Paystack to complete your payment securely.
          </p>
        </form>

        {/* Order summary */}
        <div className="h-fit rounded-lg border border-stone-200 bg-white p-6">
          <h2 className="text-[14.5px] font-medium text-stone-800">Order summary</h2>
          <div className="mt-4 space-y-3">
            {items.map((item) => (
              <div key={item.variantId} className="flex items-center justify-between text-[13px]">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-md bg-stone-100">
                    {item.imageUrl && (
                      <img src={item.imageUrl} alt="" className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div>
                    <p className="text-stone-800">{item.productName}</p>
                    <p className="text-stone-500">{item.sizeLabel} × {item.quantity}</p>
                  </div>
                </div>
                <span className="font-medium text-stone-800">GHS {(item.price * item.quantity).toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-4">
            <span className="text-[14px] font-medium text-stone-800">Total</span>
            <span className="text-[16px] font-semibold text-stone-900">GHS {totalPrice.toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { X, Plus, Minus, FileText, Check } from 'lucide-react';
import { getAdminProducts } from '../../services/productService';
import { createOfflineOrder } from '../../services/orderService';
import { normalizeApiError } from '../../lib/apiClient';
import { useReceiptViewer } from '../../hooks/useReceiptViewer';
import type { Product, ProductVariant } from '../../types/product.types';
import type { Order } from '../../types/order.types';

interface CartLine {
  variant: ProductVariant;
  productName: string;
  quantity: number;
}

interface CreateOfflineOrderModalProps {
  onClose: () => void;
  onCreated: (order: Order) => void;
}

const PAYMENT_METHODS = ['cash', 'mobile_money', 'card'];

export function CreateOfflineOrderModal({ onClose, onCreated }: CreateOfflineOrderModalProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  const { viewReceipt, loadingOrderId } = useReceiptViewer();

  useEffect(() => {
    (async () => {
      try {
        const data = await getAdminProducts();
        setProducts(data.filter((p) => p.is_active));
      } catch {
        setError('Failed to load products');
      } finally {
        setIsLoadingProducts(false);
      }
    })();
  }, []);

  function addToCart(product: Product, variant: ProductVariant) {
    setCart((prev) => {
      const existing = prev.find((l) => l.variant.id === variant.id);
      if (existing) {
        if (existing.quantity >= variant.stock_quantity) return prev;
        return prev.map((l) =>
          l.variant.id === variant.id ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      if (variant.stock_quantity <= 0) return prev;
      return [...prev, { variant, productName: product.name, quantity: 1 }];
    });
  }

  function changeQuantity(variantId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((l) =>
          l.variant.id === variantId
            ? { ...l, quantity: Math.min(l.variant.stock_quantity, Math.max(1, l.quantity + delta)) }
            : l
        )
        .filter((l) => l.quantity > 0)
    );
  }

  function removeLine(variantId: string) {
    setCart((prev) => prev.filter((l) => l.variant.id !== variantId));
  }

  const total = cart.reduce((sum, l) => sum + l.variant.price * l.quantity, 0);

  const filteredProducts = search.trim()
    ? products.filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase()))
    : products;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (cart.length === 0) {
      setError('Add at least one item to the order');
      return;
    }

    setIsSubmitting(true);
    try {
      const order = await createOfflineOrder({
        items: cart.map((l) => ({ variant_id: l.variant.id, quantity: l.quantity })),
        payment_method: paymentMethod,
        customer_name: customerName.trim() || undefined,
        customer_phone: customerPhone.trim() || undefined,
      });
      onCreated(order);
      setCompletedOrder(order);
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4">
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-lg border border-slate-200 bg-white shadow-xl shadow-slate-900/10">
        {completedOrder ? (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 ring-1 ring-emerald-200">
              <Check className="h-6 w-6 text-emerald-600" strokeWidth={2.5} />
            </div>
            <h2 className="mt-4 text-[16px] font-medium text-slate-900">Sale recorded</h2>
            <p className="mt-1 text-[13.5px] text-slate-500">
              {completedOrder.order_number} · GHS {completedOrder.total.toFixed(2)}
            </p>
            <div className="mt-6 flex gap-2">
              <button
                onClick={onClose}
                className="rounded-md px-4 py-2 text-[13.5px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              >
                Close
              </button>
              <button
                onClick={() => viewReceipt(completedOrder.id)}
                disabled={loadingOrderId === completedOrder.id}
                className="flex items-center gap-1.5 rounded-md bg-teal-600 px-4 py-2 text-[13.5px] font-medium text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <FileText className="h-[14px] w-[14px]" strokeWidth={2} />
                {loadingOrderId === completedOrder.id ? 'Opening…' : 'View receipt'}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-[16px] font-medium text-slate-900">Record offline sale</h2>
              <button onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Close">
                <X className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>

            <div className="flex flex-1 overflow-hidden">
              {/* Product picker */}
              <div className="w-1/2 overflow-y-auto border-r border-slate-200 p-4">
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search products…"
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13.5px] text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                />
                {isLoadingProducts ? (
                  <div className="flex justify-center py-8">
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-teal-600" />
                  </div>
                ) : (
                  <div className="mt-3 space-y-3">
                    {filteredProducts.map((product) => (
                      <div key={product.id}>
                        <p className="text-[12.5px] font-medium text-slate-700">{product.name}</p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {product.product_variants
                            .filter((v) => v.is_active)
                            .map((variant) => (
                              <button
                                key={variant.id}
                                type="button"
                                onClick={() => addToCart(product, variant)}
                                disabled={variant.stock_quantity <= 0}
                                className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[12px] text-slate-700 hover:border-teal-400 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                {variant.size_label} · GHS {variant.price.toFixed(2)}
                                <span className="ml-1 text-slate-400">({variant.stock_quantity})</span>
                              </button>
                            ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Cart + form */}
              <form onSubmit={handleSubmit} className="flex w-1/2 flex-col overflow-y-auto p-4">
                {error && (
                  <div className="mb-3 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700">
                    {error}
                  </div>
                )}

                <p className="text-[12.5px] font-medium text-slate-700">Cart</p>
                {cart.length === 0 ? (
                  <p className="mt-2 text-[13px] text-slate-400">No items added yet.</p>
                ) : (
                  <div className="mt-2 space-y-2">
                    {cart.map((line) => (
                      <div key={line.variant.id} className="flex items-center justify-between rounded-md border border-slate-200 px-2.5 py-2">
                        <div>
                          <p className="text-[12.5px] font-medium text-slate-800">{line.productName}</p>
                          <p className="text-[11.5px] text-slate-500">{line.variant.size_label}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button type="button" onClick={() => changeQuantity(line.variant.id, -1)} className="rounded p-0.5 text-slate-500 hover:bg-slate-100">
                            <Minus className="h-3.5 w-3.5" strokeWidth={2} />
                          </button>
                          <span className="w-5 text-center text-[12.5px] text-slate-700">{line.quantity}</span>
                          <button type="button" onClick={() => changeQuantity(line.variant.id, 1)} className="rounded p-0.5 text-slate-500 hover:bg-slate-100">
                            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                          </button>
                          <button type="button" onClick={() => removeLine(line.variant.id)} className="ml-1 rounded p-0.5 text-slate-400 hover:bg-red-50 hover:text-red-600">
                            <X className="h-3.5 w-3.5" strokeWidth={2} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-[13.5px]">
                  <span className="text-slate-500">Total</span>
                  <span className="font-medium text-slate-900">GHS {total.toFixed(2)}</span>
                </div>

                <div className="mt-4 space-y-3">
                  <div>
                    <label className="block text-[12px] font-medium text-slate-600">Payment method</label>
                    <select
  value={paymentMethod}
  onChange={(e) => setPaymentMethod(e.target.value)}
  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[13px] text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
>
  {PAYMENT_METHODS.map((m) => (
    <option key={m} value={m}>
      {m === 'mobile_money' ? 'Mobile Money' : m === 'card' ? 'Card' : 'Cash'}
    </option>
  ))}
</select>
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-slate-600">Customer name (optional)</label>
                    <input
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[13px] text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-slate-600">Customer phone (optional)</label>
                    <input
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[13px] text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                    />
                  </div>
                </div>

                <div className="mt-auto flex justify-end gap-2 pt-4">
                  <button type="button" onClick={onClose} disabled={isSubmitting} className="rounded-md px-3.5 py-2 text-[13.5px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-60">
                    Cancel
                  </button>
                  <button type="submit" disabled={isSubmitting || cart.length === 0} className="rounded-md bg-teal-600 px-3.5 py-2 text-[13.5px] font-medium text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60">
                    {isSubmitting ? 'Recording…' : 'Record sale'}
                  </button>
                </div>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
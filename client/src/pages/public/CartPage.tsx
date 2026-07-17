import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, X, ShoppingBag } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { getPublicProductById } from '../../services/publicProductService';

export default function CartPage() {
  const { items, updateQuantity, removeItem, totalPrice } = useCart();
  const navigate = useNavigate();
  const [stockWarnings, setStockWarnings] = useState<Record<string, string>>({});
  const [isValidating, setIsValidating] = useState(true);

  // Re-check current stock for everything in the cart on load, since
  // maxStock was only accurate at the moment each item was added.
  useEffect(() => {
    if (items.length === 0) {
      setIsValidating(false);
      return;
    }
    (async () => {
      setIsValidating(true);
      const warnings: Record<string, string> = {};
      const uniqueProductIds = [...new Set(items.map((i) => i.productId))];

      await Promise.all(
        uniqueProductIds.map(async (productId) => {
          try {
            const product = await getPublicProductById(productId);
            items
              .filter((i) => i.productId === productId)
              .forEach((item) => {
                const variant = product.product_variants.find((v) => v.id === item.variantId);
                if (!variant || !variant.is_active) {
                  warnings[item.variantId] = 'No longer available';
                } else if (variant.stock_quantity < item.quantity) {
                  if (variant.stock_quantity === 0) {
                    warnings[item.variantId] = 'Now out of stock';
                  } else {
                    warnings[item.variantId] = `Only ${variant.stock_quantity} left — quantity adjusted`;
                    updateQuantity(item.variantId, variant.stock_quantity);
                  }
                }
              });
          } catch {
            // If a product fetch fails, leave that item as-is rather than blocking the whole cart.
          }
        })
      );

      setStockWarnings(warnings);
      setIsValidating(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasBlockingIssue = Object.values(stockWarnings).some((w) => w.includes('longer available') || w.includes('out of stock'));

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-24 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-stone-100">
          <ShoppingBag className="h-6 w-6 text-stone-400" strokeWidth={1.75} />
        </div>
        <h1 className="mt-5 font-serif text-[22px] font-medium text-stone-900">Your cart is empty</h1>
        <p className="mt-2 text-[14px] text-stone-500">Looks like you haven't added anything yet.</p>
        <Link
          to="/products"
          className="mt-6 inline-block rounded-full bg-teal-700 px-6 py-3 text-[14px] font-medium text-white hover:bg-teal-800"
        >
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="font-serif text-[28px] font-medium text-stone-900">Your cart</h1>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[1fr,320px]">
        {/* Items */}
        <div className="divide-y divide-stone-200">
          {items.map((item) => {
            const warning = stockWarnings[item.variantId];
            const isUnavailable = warning?.includes('longer available') || warning?.includes('out of stock');
            return (
              <div key={item.variantId} className="flex gap-4 py-5">
                <div className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-md bg-stone-100">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.productName} className="h-full w-full object-cover" />
                  ) : null}
                </div>

                <div className="flex flex-1 flex-col justify-between">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-[14.5px] font-medium text-stone-900">{item.productName}</p>
                      <p className="mt-0.5 text-[13px] text-stone-500">{item.sizeLabel}</p>
                      {warning && (
                        <p className={`mt-1 text-[12px] font-medium ${isUnavailable ? 'text-red-600' : 'text-amber-600'}`}>
                          {warning}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => removeItem(item.variantId)}
                      className="rounded p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                      aria-label="Remove item"
                    >
                      <X className="h-4 w-4" strokeWidth={2} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 rounded-full border border-stone-300 px-1 py-1">
                      <button
                        onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                        disabled={isUnavailable}
                        className="flex h-6 w-6 items-center justify-center rounded-full text-stone-600 hover:bg-stone-100 disabled:opacity-40"
                      >
                        <Minus className="h-3 w-3" strokeWidth={2} />
                      </button>
                      <span className="w-5 text-center text-[13px] text-stone-800">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                        disabled={isUnavailable || item.quantity >= item.maxStock}
                        className="flex h-6 w-6 items-center justify-center rounded-full text-stone-600 hover:bg-stone-100 disabled:opacity-40"
                      >
                        <Plus className="h-3 w-3" strokeWidth={2} />
                      </button>
                    </div>
                    <p className="text-[14px] font-medium text-stone-900">
                      GHS {(item.price * item.quantity).toFixed(2)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary */}
        <div className="h-fit rounded-lg border border-stone-200 bg-white p-6">
          <h2 className="text-[14.5px] font-medium text-stone-800">Order summary</h2>
          <div className="mt-4 flex items-center justify-between text-[13.5px]">
            <span className="text-stone-500">Subtotal</span>
            <span className="text-stone-800">GHS {totalPrice.toFixed(2)}</span>
          </div>
          <p className="mt-1.5 text-[12px] text-stone-400">Shipping calculated at checkout.</p>

          <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-4">
            <span className="text-[14px] font-medium text-stone-800">Total</span>
            <span className="text-[16px] font-semibold text-stone-900">GHS {totalPrice.toFixed(2)}</span>
          </div>

          {hasBlockingIssue && (
            <p className="mt-3 text-[12.5px] text-red-600">
              Remove unavailable items before checking out.
            </p>
          )}

          <button
            onClick={() => navigate('/checkout')}
            disabled={isValidating || hasBlockingIssue}
            className="mt-5 w-full rounded-full bg-teal-700 py-3 text-[14px] font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-stone-300"
          >
            {isValidating ? 'Checking availability…' : 'Proceed to checkout'}
          </button>

          <Link
            to="/products"
            className="mt-3 block text-center text-[13px] font-medium text-stone-500 hover:text-stone-800"
          >
            Continue shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
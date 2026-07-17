import { useState } from 'react';
import type { FormEvent } from 'react'
import { createVariant } from '../../services/variantService';
import { normalizeApiError } from '../../lib/apiClient';
import type { ProductVariant } from '../../types/product.types.ts';

interface CreateVariantModalProps {
  productId: string;
  productName: string;
  onClose: () => void;
  onCreated: (variant: ProductVariant) => void;
}

export function CreateVariantModal({ productId, productName, onClose, onCreated }: CreateVariantModalProps) {
  const [sizeLabel, setSizeLabel] = useState('');
  const [sku, setSku] = useState('');
  const [price, setPrice] = useState('');
  const [stockQuantity, setStockQuantity] = useState('0');
  const [threshold, setThreshold] = useState('5');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!sizeLabel.trim() || !sku.trim() || !price || Number(price) <= 0) {
      setError('Fill in all required fields with valid values');
      return;
    }

    setIsSubmitting(true);
    try {
      const variant = await createVariant({
        product_id: productId,
        size_label: sizeLabel.trim(),
        sku: sku.trim(),
        price: Number(price),
        stock_quantity: Number(stockQuantity || 0),
        low_stock_threshold: Number(threshold || 5),
      });
      onCreated(variant);
      onClose();
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4">
      <div className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/10">
        <h2 className="text-[16px] font-medium text-slate-900">Add variant</h2>
        <p className="mt-1 text-[13px] text-slate-500">{productName}</p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-[12.5px] font-medium text-slate-600">Size / label</label>
            <input
              value={sizeLabel}
              onChange={(e) => setSizeLabel(e.target.value)}
              disabled={isSubmitting}
              className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[14px] text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 disabled:opacity-60"
              placeholder="1 litre"
            />
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-slate-600">SKU</label>
            <input
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              disabled={isSubmitting}
              className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[14px] text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 disabled:opacity-60"
              placeholder="WB-1000-BLU"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12.5px] font-medium text-slate-600">Price (GHS)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                disabled={isSubmitting}
                className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[14px] text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-slate-600">Low stock at</label>
              <input
                type="number"
                min="0"
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                disabled={isSubmitting}
                className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[14px] text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-slate-600">Initial stock quantity</label>
            <input
              type="number"
              min="0"
              value={stockQuantity}
              onChange={(e) => setStockQuantity(e.target.value)}
              disabled={isSubmitting}
              className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[14px] text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 disabled:opacity-60"
              placeholder="0"
            />
            <p className="mt-1 text-[11.5px] text-slate-500">Recorded as a "restock" stock movement.</p>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-md px-3.5 py-2 text-[13.5px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-md bg-teal-600 px-3.5 py-2 text-[13.5px] font-medium text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Creating…' : 'Add variant'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
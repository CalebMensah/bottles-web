import { FormEvent, useState } from 'react';
import { adjustStock } from '../../services/variantService';
import { normalizeApiError } from '../../lib/apiClient';
import type { ProductVariant } from '../../types/product.types.ts';
import type { StockAdjustmentReason } from '../../types/variant.types.ts';

interface AdjustStockModalProps {
  variant: ProductVariant;
  productName: string;
  onClose: () => void;
  onAdjusted: (updated: ProductVariant) => void;
}

const REASONS: { value: StockAdjustmentReason; label: string }[] = [
  { value: 'restock', label: 'Restock' },
  { value: 'correction', label: 'Correction' },
  { value: 'damage', label: 'Damage / loss' },
  { value: 'return', label: 'Customer return' },
];

export function AdjustStockModal({ variant, productName, onClose, onAdjusted }: AdjustStockModalProps) {
  const [direction, setDirection] = useState<'increase' | 'decrease'>('increase');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState<StockAdjustmentReason>('restock');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resultingStock =
    amount && !isNaN(Number(amount))
      ? variant.stock_quantity + (direction === 'increase' ? Number(amount) : -Number(amount))
      : variant.stock_quantity;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const numericAmount = Number(amount);
    if (!amount || numericAmount <= 0) {
      setError('Enter a quantity greater than 0');
      return;
    }
    if (direction === 'decrease' && numericAmount > variant.stock_quantity) {
      setError(`Cannot remove more than the current stock (${variant.stock_quantity})`);
      return;
    }

    setIsSubmitting(true);
    try {
      const updated = await adjustStock(variant.id, {
        change_amount: direction === 'increase' ? numericAmount : -numericAmount,
        reason,
        notes: notes.trim() || undefined,
      });
      onAdjusted(updated);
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
        <h2 className="text-[16px] font-medium text-slate-900">Adjust stock</h2>
        <p className="mt-1 text-[13px] text-slate-500">
          {productName} — {variant.size_label}
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700">
              {error}
            </div>
          )}

          <div className="flex rounded-md border border-slate-300 p-0.5">
            <button
              type="button"
              onClick={() => setDirection('increase')}
              className={`flex-1 rounded-[5px] py-1.5 text-[13px] font-medium transition-colors ${
                direction === 'increase' ? 'bg-emerald-600 text-white' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Add stock
            </button>
            <button
              type="button"
              onClick={() => setDirection('decrease')}
              className={`flex-1 rounded-[5px] py-1.5 text-[13px] font-medium transition-colors ${
                direction === 'decrease' ? 'bg-red-600 text-white' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Remove stock
            </button>
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-slate-600">Quantity</label>
            <input
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={isSubmitting}
              className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[14px] text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 disabled:opacity-60"
              placeholder="0"
            />
            <p className="mt-1.5 text-[12px] text-slate-500">
              Current: {variant.stock_quantity} → New: <span className="font-medium text-slate-700">{resultingStock}</span>
            </p>
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-slate-600">Reason</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as StockAdjustmentReason)}
              disabled={isSubmitting}
              className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[14px] text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 disabled:opacity-60"
            >
              {REASONS.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-slate-600">Notes (optional)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={isSubmitting}
              rows={2}
              className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[14px] text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 disabled:opacity-60"
              placeholder="e.g. Supplier delivery #4521"
            />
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
              {isSubmitting ? 'Saving…' : 'Confirm adjustment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
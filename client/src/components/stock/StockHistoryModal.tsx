import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { getStockHistory } from '../../services/variantService';
import { normalizeApiError } from '../../lib/apiClient';
import type { StockMovement } from '../../types/variant.types.ts';

interface StockHistoryModalProps {
  variantId: string;
  variantLabel: string;
  onClose: () => void;
}

export function StockHistoryModal({ variantId, variantLabel, onClose }: StockHistoryModalProps) {
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await getStockHistory(variantId);
        setMovements(data);
      } catch (err) {
        setError(normalizeApiError(err).message);
      } finally {
        setIsLoading(false);
      }
    })();
  }, [variantId]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4">
      <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/10">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[16px] font-medium text-slate-900">Stock history</h2>
            <p className="mt-0.5 text-[13px] text-slate-500">{variantLabel}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        <div className="mt-4 max-h-96 overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center py-10">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-teal-600" />
            </div>
          ) : error ? (
            <p className="py-6 text-center text-[13px] text-red-600">{error}</p>
          ) : movements.length === 0 ? (
            <p className="py-6 text-center text-[13px] text-slate-500">No stock movements yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {movements.map((m) => (
                <div key={m.id} className="flex items-center justify-between py-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[13.5px] font-medium ${
                          m.change_amount >= 0 ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {m.change_amount >= 0 ? '+' : ''}{m.change_amount}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-600">
                        {m.reason}
                      </span>
                    </div>
                    {m.notes && <p className="mt-1 text-[12.5px] text-slate-500">{m.notes}</p>}
                  </div>
                  <div className="text-right">
                    <p className="text-[12px] text-slate-500">{m.staff_profiles?.full_name ?? 'Unknown'}</p>
                    <p className="text-[11.5px] text-slate-400">
                      {new Date(m.created_at).toLocaleDateString()} {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
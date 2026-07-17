import { useEffect, useState, useCallback } from 'react';
import { AlertTriangle, Plus, Pencil, Trash2, History, ChevronDown } from 'lucide-react';
import { getAdminProducts } from '../../services/productService';
import { getLowStockVariants, deleteVariant } from '../../services/variantService';
import { normalizeApiError } from '../../lib/apiClient';
import { AdjustStockModal } from '../../components/stock/AdjustStockModal';
import { EditVariantModal } from '../../components/stock/EditVariantModal';
import { StockHistoryModal } from '../../components/stock/StockHistoryModal';
import { CreateVariantModal } from '../../components/stock/CreateVariantModal';
import type { Product, ProductVariant } from '../../types/product.types';
import type { LowStockVariant } from '../../types/variant.types.ts';

type ModalState =
  | { type: 'adjust'; variant: ProductVariant; productName: string }
  | { type: 'edit'; variant: ProductVariant; productName: string }
  | { type: 'history'; variantId: string; label: string }
  | { type: 'create'; productId: string; productName: string }
  | { type: 'delete'; variant: ProductVariant; productName: string }
  | null;

export default function VariantsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [lowStock, setLowStock] = useState<LowStockVariant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [expandedProductId, setExpandedProductId] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [productsData, lowStockData] = await Promise.all([
        getAdminProducts(),
        getLowStockVariants(),
      ]);
      setProducts(productsData);
      setLowStock(lowStockData);
      if (!expandedProductId && productsData.length > 0) {
        setExpandedProductId(productsData[0].id);
      }
    } catch (err) {
      setLoadError(normalizeApiError(err).message);
    } finally {
      setIsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function replaceVariant(updated: ProductVariant) {
    setProducts((prev) =>
      prev.map((p) => ({
        ...p,
        product_variants: p.product_variants.map((v) => (v.id === updated.id ? updated : v)),
      }))
    );
    loadLowStockOnly();
  }

  function addVariantToProduct(productId: string, variant: ProductVariant) {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId ? { ...p, product_variants: [...p.product_variants, variant] } : p
      )
    );
    loadLowStockOnly();
  }

  async function loadLowStockOnly() {
    try {
      const data = await getLowStockVariants();
      setLowStock(data);
    } catch {
      // Non-critical — the main table already reflects the change either way.
    }
  }

  async function confirmDelete() {
    if (modal?.type !== 'delete') return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteVariant(modal.variant.id);
      setProducts((prev) =>
        prev.map((p) => ({
          ...p,
          product_variants: p.product_variants.filter((v) => v.id !== modal.variant.id),
        }))
      );
      setModal(null);
    } catch (err) {
      setDeleteError(normalizeApiError(err).message);
    } finally {
      setIsDeleting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center py-24">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200 border-t-teal-600" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="p-8 text-center">
        <p className="text-[13.5px] text-red-600">{loadError}</p>
        <button onClick={loadData} className="mt-3 text-[13px] font-medium text-teal-700 hover:text-teal-800">
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div>
        <h1 className="text-[20px] font-medium text-slate-900">Stock</h1>
        <p className="mt-1 text-[13.5px] text-slate-500">Manage variants, pricing, and inventory levels.</p>
      </div>

      {lowStock.length > 0 && (
        <div className="mt-5 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3.5">
          <AlertTriangle className="mt-0.5 h-[16px] w-[16px] flex-shrink-0 text-amber-600" strokeWidth={2} />
          <div>
            <p className="text-[13.5px] font-medium text-amber-800">
              {lowStock.length} variant{lowStock.length > 1 ? 's' : ''} at or below their low stock threshold
            </p>
            <p className="mt-0.5 text-[13px] text-amber-700">
              {lowStock.map((v) => `${v.products?.name ?? 'Unknown'} — ${v.size_label} (${v.stock_quantity} left)`).join(', ')}
            </p>
          </div>
        </div>
      )}

      <div className="mt-6 space-y-3">
        {products.map((product) => {
          const isExpanded = expandedProductId === product.id;
          return (
            <div key={product.id} className="overflow-hidden rounded-lg border border-slate-200">
              <button
                onClick={() => setExpandedProductId(isExpanded ? null : product.id)}
                className="flex w-full items-center justify-between bg-slate-50 px-5 py-3.5 text-left hover:bg-slate-100"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-[13.5px] font-medium text-slate-800">{product.name}</span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11.5px] text-slate-500 ring-1 ring-slate-200">
                    {product.product_variants.length} variant{product.product_variants.length !== 1 ? 's' : ''}
                  </span>
                </div>
                <ChevronDown
                  className={`h-4 w-4 text-slate-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                  strokeWidth={2}
                />
              </button>

              {isExpanded && (
                <div>
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-slate-100">
                        <th className="px-5 py-2.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">Size</th>
                        <th className="px-5 py-2.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">SKU</th>
                        <th className="px-5 py-2.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">Price</th>
                        <th className="px-5 py-2.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">Stock</th>
                        <th className="px-5 py-2.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">Status</th>
                        <th className="px-5 py-2.5 text-[11px] font-medium uppercase tracking-wide text-slate-500 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {product.product_variants.map((variant) => {
                        const isLow = variant.stock_quantity <= variant.low_stock_threshold;
                        return (
                          <tr key={variant.id} className="border-b border-slate-100 last:border-0">
                            <td className="px-5 py-3 text-[13px] text-slate-700">{variant.size_label}</td>
                            <td className="px-5 py-3 text-[13px] text-slate-500">{variant.sku}</td>
                            <td className="px-5 py-3 text-[13px] text-slate-600">GHS {variant.price.toFixed(2)}</td>
                            <td className="px-5 py-3">
                              <span className={`text-[13px] font-medium ${isLow ? 'text-amber-700' : 'text-slate-700'}`}>
                                {variant.stock_quantity}
                              </span>
                              {isLow && <span className="ml-1.5 text-[11px] text-amber-600">low</span>}
                            </td>
                            <td className="px-5 py-3">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                                  variant.is_active
                                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                                    : 'bg-slate-100 text-slate-500 ring-1 ring-slate-200'
                                }`}
                              >
                                {variant.is_active ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                            <td className="px-5 py-3">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={() => setModal({ type: 'adjust', variant, productName: product.name })}
                                  className="rounded-md px-2 py-1 text-[12px] font-medium text-teal-700 hover:bg-teal-50"
                                >
                                  Adjust stock
                                </button>
                                <button
                                  onClick={() => setModal({ type: 'history', variantId: variant.id, label: `${product.name} — ${variant.size_label}` })}
                                  className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                                  aria-label="View stock history"
                                >
                                  <History className="h-[15px] w-[15px]" strokeWidth={2} />
                                </button>
                                <button
                                  onClick={() => setModal({ type: 'edit', variant, productName: product.name })}
                                  className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                                  aria-label="Edit variant"
                                >
                                  <Pencil className="h-[15px] w-[15px]" strokeWidth={2} />
                                </button>
                                <button
                                  onClick={() => setModal({ type: 'delete', variant, productName: product.name })}
                                  className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                                  aria-label="Delete variant"
                                >
                                  <Trash2 className="h-[15px] w-[15px]" strokeWidth={2} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <div className="border-t border-slate-100 px-5 py-3">
                    <button
                      onClick={() => setModal({ type: 'create', productId: product.id, productName: product.name })}
                      className="flex items-center gap-1.5 text-[12.5px] font-medium text-teal-700 hover:text-teal-800"
                    >
                      <Plus className="h-[13px] w-[13px]" strokeWidth={2} />
                      Add variant
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {modal?.type === 'adjust' && (
        <AdjustStockModal
          variant={modal.variant}
          productName={modal.productName}
          onClose={() => setModal(null)}
          onAdjusted={replaceVariant}
        />
      )}

      {modal?.type === 'edit' && (
        <EditVariantModal
          variant={modal.variant}
          productName={modal.productName}
          onClose={() => setModal(null)}
          onSaved={replaceVariant}
        />
      )}

      {modal?.type === 'history' && (
        <StockHistoryModal
          variantId={modal.variantId}
          variantLabel={modal.label}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.type === 'create' && (
        <CreateVariantModal
          productId={modal.productId}
          productName={modal.productName}
          onClose={() => setModal(null)}
          onCreated={(variant) => addVariantToProduct(modal.productId, variant)}
        />
      )}

      {modal?.type === 'delete' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4">
          <div className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/10">
            <h2 className="text-[16px] font-medium text-slate-900">Delete variant</h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-slate-500">
              Delete <span className="font-medium text-slate-700">{modal.productName} — {modal.variant.size_label}</span>?
              This can't be undone.
            </p>
            {deleteError && (
              <div className="mt-3 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700">
                {deleteError}
              </div>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setModal(null)}
                disabled={isDeleting}
                className="rounded-md px-3.5 py-2 text-[13.5px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={isDeleting}
                className="rounded-md bg-red-600 px-3.5 py-2 text-[13.5px] font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isDeleting ? 'Deleting…' : 'Delete variant'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
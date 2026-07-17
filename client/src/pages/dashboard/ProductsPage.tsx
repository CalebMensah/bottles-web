import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { getAdminProducts, deleteProduct } from '../../services/productService';
import { normalizeApiError } from '../../lib/apiClient';
import type { Product } from '../../types/product.types.ts';

function priceRange(product: Product): string {
  const prices = product.product_variants.map((v) => v.price);
  if (prices.length === 0) return '—';
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return min === max ? `GHS ${min.toFixed(2)}` : `GHS ${min.toFixed(2)} – ${max.toFixed(2)}`;
}

function totalStock(product: Product): number {
  return product.product_variants.reduce((sum, v) => sum + v.stock_quantity, 0);
}

export default function ProductsPage() {
  const navigate = useNavigate();
  const basePath = location.pathname.startsWith('/admin') ? '/admin' : '/staff';

  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await getAdminProducts();
      setProducts(data);
    } catch (err) {
      setLoadError(normalizeApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  async function confirmDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteProduct(deleteTarget.id);
      setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(normalizeApiError(err).message);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[20px] font-medium text-slate-900">Products</h1>
          <p className="mt-1 text-[13.5px] text-slate-500">
            Manage your product catalog and variants.
          </p>
        </div>
        <button
          onClick={() => navigate(`${basePath}/products/new`)}
          className="flex items-center gap-1.5 rounded-md bg-teal-600 px-3.5 py-2 text-[13.5px] font-medium text-white hover:bg-teal-700"
        >
          <Plus className="h-[15px] w-[15px]" strokeWidth={2} />
          Add new product
        </button>
      </div>

      <div className="mt-6 overflow-hidden rounded-lg border border-slate-200">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-teal-600" />
          </div>
        ) : loadError ? (
          <div className="px-6 py-10 text-center">
            <p className="text-[13.5px] text-red-600">{loadError}</p>
            <button
              onClick={loadProducts}
              className="mt-3 text-[13px] font-medium text-teal-700 hover:text-teal-800"
            >
              Try again
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-[13.5px] text-slate-500">No products yet.</p>
            <button
              onClick={() => navigate(`${basePath}/products/new`)}
              className="mt-3 text-[13px] font-medium text-teal-700 hover:text-teal-800"
            >
              Add your first product
            </button>
          </div>
        ) : (
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="px-5 py-3 text-[11.5px] font-medium uppercase tracking-wide text-slate-500">Product</th>
                <th className="px-5 py-3 text-[11.5px] font-medium uppercase tracking-wide text-slate-500">Variants</th>
                <th className="px-5 py-3 text-[11.5px] font-medium uppercase tracking-wide text-slate-500">Price</th>
                <th className="px-5 py-3 text-[11.5px] font-medium uppercase tracking-wide text-slate-500">Stock</th>
                <th className="px-5 py-3 text-[11.5px] font-medium uppercase tracking-wide text-slate-500">Status</th>
                <th className="px-5 py-3 text-[11.5px] font-medium uppercase tracking-wide text-slate-500 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => {
                const primaryImage =
                  product.product_images.find((img) => img.is_primary) ?? product.product_images[0];
                return (
                  <tr key={product.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-50">
                          {primaryImage ? (
                            <img
                              src={primaryImage.image_url}
                              alt={product.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[10px] text-slate-400">
                              No image
                            </div>
                          )}
                        </div>
                        <span className="text-[13.5px] font-medium text-slate-800">{product.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-[13px] text-slate-500">
                      {product.product_variants.length}
                    </td>
                    <td className="px-5 py-3.5 text-[13px] text-slate-600">{priceRange(product)}</td>
                    <td className="px-5 py-3.5 text-[13px] text-slate-600">{totalStock(product)}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium ${
                          product.is_active
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                            : 'bg-slate-100 text-slate-500 ring-1 ring-slate-200'
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${product.is_active ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                        {product.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => navigate(`${basePath}/products/${product.id}/edit`)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                          aria-label="Edit product"
                        >
                          <Pencil className="h-[15px] w-[15px]" strokeWidth={2} />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(product)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                          aria-label="Delete product"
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
        )}
      </div>

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4">
          <div className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/10">
            <h2 className="text-[16px] font-medium text-slate-900">Delete product</h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-slate-500">
              This will permanently delete <span className="font-medium text-slate-700">{deleteTarget.name}</span>,
              its variants, and its images. This can't be undone.
            </p>
            {deleteError && (
              <div className="mt-3 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700">
                {deleteError}
              </div>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setDeleteTarget(null)}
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
                {isDeleting ? 'Deleting…' : 'Delete product'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
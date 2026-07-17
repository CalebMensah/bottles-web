import { FormEvent, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, X } from 'lucide-react';
import { getProductById, updateProduct } from '../../services/productService';
import { normalizeApiError } from '../../lib/apiClient';
import type { Product, ProductImage } from '../../types/product.types';

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const basePath = location.pathname.startsWith('/admin') ? '/admin' : '/staff';

  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [existingImages, setExistingImages] = useState<ProductImage[]>([]);
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([]);
  const [newImages, setNewImages] = useState<File[]>([]);
  const [newImagePreviews, setNewImagePreviews] = useState<string[]>([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    (async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const data = await getProductById(id);
        setProduct(data);
        setName(data.name);
        setDescription(data.description ?? '');
        setIsActive(data.is_active);
        setExistingImages([...data.product_images].sort((a, b) => a.sort_order - b.sort_order));
      } catch (err) {
        setLoadError(normalizeApiError(err).message);
      } finally {
        setIsLoading(false);
      }
    })();
  }, [id]);

  function toggleRemoveExistingImage(imageId: string) {
    setRemovedImageIds((prev) =>
      prev.includes(imageId) ? prev.filter((i) => i !== imageId) : [...prev, imageId]
    );
  }

  function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    setNewImages((prev) => [...prev, ...files]);
    setNewImagePreviews((prev) => [...prev, ...files.map((f) => URL.createObjectURL(f))]);
    e.target.value = '';
  }

  function removeNewImage(index: number) {
    setNewImages((prev) => prev.filter((_, i) => i !== index));
    setNewImagePreviews((prev) => prev.filter((_, i) => i !== index));
  }

  function validate(): boolean {
    const errors: Record<string, string> = {};
    if (!name.trim()) errors.name = 'Product name is required';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!id || !validate()) return;

    setIsSubmitting(true);
    try {
      const updated = await updateProduct(id, {
        name: name.trim(),
        description: description.trim(),
        is_active: isActive,
        removeImageIds: removedImageIds,
        newImages,
      });
      setProduct(updated);
      setExistingImages([...updated.product_images].sort((a, b) => a.sort_order - b.sort_order));
      setRemovedImageIds([]);
      setNewImages([]);
      setNewImagePreviews([]);
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center py-24">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200 border-t-teal-600" />
      </div>
    );
  }

  if (loadError || !product) {
    return (
      <div className="mx-auto max-w-3xl p-8 text-center">
        <p className="text-[13.5px] text-red-600">{loadError ?? 'Product not found'}</p>
        <button
          onClick={() => navigate(`${basePath}/products`)}
          className="mt-3 text-[13px] font-medium text-teal-700 hover:text-teal-800"
        >
          Back to products
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl p-8">
      <button
        onClick={() => navigate(`${basePath}/products`)}
        className="mb-4 flex items-center gap-1.5 text-[13px] font-medium text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft className="h-[14px] w-[14px]" strokeWidth={2} />
        Back to products
      </button>

      <h1 className="text-[20px] font-medium text-slate-900">Edit product</h1>
      <p className="mt-1 text-[13.5px] text-slate-500">Update product details and images.</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-8">
        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700">
            {error}
          </div>
        )}

        {/* Basic details */}
        <section className="rounded-lg border border-slate-200 p-5">
          <h2 className="text-[14px] font-medium text-slate-800">Product details</h2>
          <div className="mt-4 space-y-4">
            <div>
              <label className="block text-[12.5px] font-medium text-slate-600">Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isSubmitting}
                className={`mt-1.5 w-full rounded-md border bg-white px-3 py-2 text-[14px] text-slate-900 focus:outline-none focus:ring-1 disabled:opacity-60 ${
                  fieldErrors.name
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
                    : 'border-slate-300 focus:border-teal-600 focus:ring-teal-600'
                }`}
              />
              {fieldErrors.name && <p className="mt-1 text-[12px] text-red-600">{fieldErrors.name}</p>}
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-slate-600">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={isSubmitting}
                rows={4}
                className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[14px] text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 disabled:opacity-60"
              />
            </div>

            <label className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                disabled={isSubmitting}
                className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-600"
              />
              <span className="text-[13.5px] text-slate-700">
                Active — visible on the public storefront
              </span>
            </label>
          </div>
        </section>

        {/* Variants — read only, managed from Stock page */}
        <section className="rounded-lg border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-medium text-slate-800">Variants</h2>
            <button
              type="button"
              onClick={() => navigate(`${basePath}/variants`)}
              className="text-[12.5px] font-medium text-teal-700 hover:text-teal-800"
            >
              Manage on Stock page →
            </button>
          </div>
          <div className="mt-3 divide-y divide-slate-100">
            {product.product_variants.map((v) => (
              <div key={v.id} className="flex items-center justify-between py-2.5 text-[13px]">
                <div>
                  <span className="font-medium text-slate-800">{v.size_label}</span>
                  <span className="ml-2 text-slate-400">{v.sku}</span>
                </div>
                <div className="flex items-center gap-4 text-slate-500">
                  <span>GHS {v.price.toFixed(2)}</span>
                  <span>{v.stock_quantity} in stock</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      v.is_active
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {v.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Images */}
        <section className="rounded-lg border border-slate-200 p-5">
          <h2 className="text-[14px] font-medium text-slate-800">Images</h2>

          <div className="mt-4 flex flex-wrap gap-3">
            {existingImages.map((img) => {
              const markedForRemoval = removedImageIds.includes(img.id);
              return (
                <div
                  key={img.id}
                  className={`group relative h-20 w-20 overflow-hidden rounded-md border ${
                    markedForRemoval ? 'border-red-300 opacity-40' : 'border-slate-200'
                  }`}
                >
                  <img src={img.image_url} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => toggleRemoveExistingImage(img.id)}
                    className={`absolute right-1 top-1 rounded-full p-0.5 text-white ${
                      markedForRemoval ? 'bg-red-600' : 'bg-slate-900/70 opacity-0 group-hover:opacity-100'
                    }`}
                    aria-label={markedForRemoval ? 'Undo remove' : 'Remove image'}
                  >
                    <X className="h-3 w-3" strokeWidth={2.5} />
                  </button>
                  {img.is_primary && !markedForRemoval && (
                    <span className="absolute bottom-0 left-0 right-0 bg-slate-900/70 py-0.5 text-center text-[9px] font-medium text-white">
                      Primary
                    </span>
                  )}
                  {markedForRemoval && (
                    <span className="absolute bottom-0 left-0 right-0 bg-red-600/90 py-0.5 text-center text-[9px] font-medium text-white">
                      Will remove
                    </span>
                  )}
                </div>
              );
            })}

            {newImagePreviews.map((src, i) => (
              <div key={src} className="group relative h-20 w-20 overflow-hidden rounded-md border border-teal-300">
                <img src={src} alt="" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeNewImage(i)}
                  className="absolute right-1 top-1 rounded-full bg-slate-900/70 p-0.5 text-white opacity-0 transition-opacity group-hover:opacity-100"
                  aria-label="Remove image"
                >
                  <X className="h-3 w-3" strokeWidth={2.5} />
                </button>
                <span className="absolute bottom-0 left-0 right-0 bg-teal-700/90 py-0.5 text-center text-[9px] font-medium text-white">
                  New
                </span>
              </div>
            ))}

            {existingImages.length - removedImageIds.length + newImages.length < 6 && (
              <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed border-slate-300 text-slate-400 hover:border-teal-400 hover:text-teal-600">
                <Plus className="h-4 w-4" strokeWidth={2} />
                <span className="text-[10.5px]">Add</span>
                <input type="file" accept="image/*" multiple className="hidden" onChange={handleImageSelect} disabled={isSubmitting} />
              </label>
            )}
          </div>
        </section>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => navigate(`${basePath}/products`)}
            disabled={isSubmitting}
            className="rounded-md px-4 py-2 text-[13.5px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-md bg-teal-600 px-4 py-2 text-[13.5px] font-medium text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
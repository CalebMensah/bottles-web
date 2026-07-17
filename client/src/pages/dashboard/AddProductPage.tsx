import { useState } from 'react';
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom';
import { Plus, X, ArrowLeft } from 'lucide-react';
import { createProduct } from '../../services/productService';
import { normalizeApiError } from '../../lib/apiClient';
import type { NewVariantInput } from '../../types/product.types.ts';

function emptyVariant(): NewVariantInput {
  return {
    key: crypto.randomUUID(),
    size_label: '',
    sku: '',
    price: '',
    stock_quantity: '',
    low_stock_threshold: '5',
  };
}

export default function AddProductPage() {
  const navigate = useNavigate();
  const basePath = location.pathname.startsWith('/admin') ? '/admin' : '/staff';

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [variants, setVariants] = useState<NewVariantInput[]>([emptyVariant()]);
  const [images, setImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function updateVariant(key: string, field: keyof NewVariantInput, value: string) {
    setVariants((prev) => prev.map((v) => (v.key === key ? { ...v, [field]: value } : v)));
  }

  function addVariant() {
    setVariants((prev) => [...prev, emptyVariant()]);
  }

  function removeVariant(key: string) {
    setVariants((prev) => (prev.length > 1 ? prev.filter((v) => v.key !== key) : prev));
  }

  function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    setImages((prev) => [...prev, ...files]);
    setImagePreviews((prev) => [...prev, ...files.map((f) => URL.createObjectURL(f))]);
    e.target.value = ''; // allow re-selecting the same file later
  }

  function removeImage(index: number) {
    setImages((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
  }

  function validate(): boolean {
    const errors: Record<string, string> = {};
    if (!name.trim()) errors.name = 'Product name is required';

    variants.forEach((v, i) => {
      if (!v.size_label.trim()) errors[`variant-${i}-size`] = 'Required';
      if (!v.sku.trim()) errors[`variant-${i}-sku`] = 'Required';
      if (!v.price || Number(v.price) <= 0) errors[`variant-${i}-price`] = 'Enter a valid price';
      if (v.stock_quantity === '' || Number(v.stock_quantity) < 0)
        errors[`variant-${i}-stock`] = 'Enter a valid quantity';
    });

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const product = await createProduct({
        name: name.trim(),
        description: description.trim(),
        variants: variants.map((v) => ({
          size_label: v.size_label.trim(),
          sku: v.sku.trim(),
          price: Number(v.price),
          stock_quantity: Number(v.stock_quantity),
          low_stock_threshold: Number(v.low_stock_threshold || 5),
        })),
        images,
      });
      navigate(`${basePath}/products/${product.id}/edit`, { replace: true });
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setIsSubmitting(false);
    }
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

      <h1 className="text-[20px] font-medium text-slate-900">Add new product</h1>
      <p className="mt-1 text-[13.5px] text-slate-500">
        Create a product with its variants and images.
      </p>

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
                className={`mt-1.5 w-full rounded-md border bg-white px-3 py-2 text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 disabled:opacity-60 ${
                  fieldErrors.name
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
                    : 'border-slate-300 focus:border-teal-600 focus:ring-teal-600'
                }`}
                placeholder="500ml Reusable Water Bottle"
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
                className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[14px] text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 disabled:opacity-60"
                placeholder="Optional description shown on the storefront"
              />
            </div>
          </div>
        </section>

        {/* Variants */}
        <section className="rounded-lg border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-medium text-slate-800">Variants</h2>
            <button
              type="button"
              onClick={addVariant}
              className="flex items-center gap-1 text-[12.5px] font-medium text-teal-700 hover:text-teal-800"
            >
              <Plus className="h-[13px] w-[13px]" strokeWidth={2} />
              Add variant
            </button>
          </div>

          <div className="mt-4 space-y-4">
            {variants.map((variant, i) => (
              <div key={variant.key} className="rounded-md border border-slate-200 bg-slate-50/60 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-medium uppercase tracking-wide text-slate-500">
                    Variant {i + 1}
                  </span>
                  {variants.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeVariant(variant.key)}
                      className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-red-600"
                      aria-label="Remove variant"
                    >
                      <X className="h-[14px] w-[14px]" strokeWidth={2} />
                    </button>
                  )}
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-[11.5px] font-medium text-slate-500">Size / label</label>
                    <input
                      value={variant.size_label}
                      onChange={(e) => updateVariant(variant.key, 'size_label', e.target.value)}
                      disabled={isSubmitting}
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[13px] text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 disabled:opacity-60"
                      placeholder="500ml"
                    />
                    {fieldErrors[`variant-${i}-size`] && (
                      <p className="mt-1 text-[11px] text-red-600">{fieldErrors[`variant-${i}-size`]}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-medium text-slate-500">SKU</label>
                    <input
                      value={variant.sku}
                      onChange={(e) => updateVariant(variant.key, 'sku', e.target.value)}
                      disabled={isSubmitting}
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[13px] text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 disabled:opacity-60"
                      placeholder="WB-500-BLU"
                    />
                    {fieldErrors[`variant-${i}-sku`] && (
                      <p className="mt-1 text-[11px] text-red-600">{fieldErrors[`variant-${i}-sku`]}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-medium text-slate-500">Price (GHS)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={variant.price}
                      onChange={(e) => updateVariant(variant.key, 'price', e.target.value)}
                      disabled={isSubmitting}
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[13px] text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 disabled:opacity-60"
                      placeholder="25.00"
                    />
                    {fieldErrors[`variant-${i}-price`] && (
                      <p className="mt-1 text-[11px] text-red-600">{fieldErrors[`variant-${i}-price`]}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-medium text-slate-500">Stock quantity</label>
                    <input
                      type="number"
                      min="0"
                      value={variant.stock_quantity}
                      onChange={(e) => updateVariant(variant.key, 'stock_quantity', e.target.value)}
                      disabled={isSubmitting}
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[13px] text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 disabled:opacity-60"
                      placeholder="100"
                    />
                    {fieldErrors[`variant-${i}-stock`] && (
                      <p className="mt-1 text-[11px] text-red-600">{fieldErrors[`variant-${i}-stock`]}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-medium text-slate-500">Low stock alert at</label>
                    <input
                      type="number"
                      min="0"
                      value={variant.low_stock_threshold}
                      onChange={(e) => updateVariant(variant.key, 'low_stock_threshold', e.target.value)}
                      disabled={isSubmitting}
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[13px] text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 disabled:opacity-60"
                      placeholder="5"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Images */}
        <section className="rounded-lg border border-slate-200 p-5">
          <h2 className="text-[14px] font-medium text-slate-800">Images</h2>
          <p className="mt-1 text-[12.5px] text-slate-500">Up to 6 images. The first image is used as the primary thumbnail.</p>

          <div className="mt-4 flex flex-wrap gap-3">
            {imagePreviews.map((src, i) => (
              <div key={src} className="group relative h-20 w-20 overflow-hidden rounded-md border border-slate-200">
                <img src={src} alt="" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeImage(i)}
                  className="absolute right-1 top-1 rounded-full bg-slate-900/70 p-0.5 text-white opacity-0 transition-opacity group-hover:opacity-100"
                  aria-label="Remove image"
                >
                  <X className="h-3 w-3" strokeWidth={2.5} />
                </button>
                {i === 0 && (
                  <span className="absolute bottom-0 left-0 right-0 bg-slate-900/70 py-0.5 text-center text-[9px] font-medium text-white">
                    Primary
                  </span>
                )}
              </div>
            ))}

            {images.length < 6 && (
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
            {isSubmitting ? 'Creating…' : 'Create product'}
          </button>
        </div>
      </form>
    </div>
  );
}
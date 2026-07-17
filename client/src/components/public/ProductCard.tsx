import { Link } from 'react-router-dom';
import type { Product } from '../../types/product.types';

function priceDisplay(product: Product): string {
  const activeVariants = product.product_variants.filter((v) => v.is_active);
  if (activeVariants.length === 0) return '—';
  const prices = activeVariants.map((v) => v.price);
  const min = Math.min(...prices);
  return `GHS ${min.toFixed(2)}`;
}

export function ProductCard({ product }: { product: Product }) {
  const primaryImage =
    product.product_images.find((img) => img.is_primary) ?? product.product_images[0];
  const inStock = product.product_variants.some((v) => v.is_active && v.stock_quantity > 0);

  return (
    <Link to={`/products/${product.id}`} className="group block">
      <div className="aspect-square overflow-hidden rounded-lg bg-stone-100">
        {primaryImage ? (
          <img
            src={primaryImage.image_url}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[13px] text-stone-400">
            No image
          </div>
        )}
        {!inStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-stone-900/40">
            <span className="rounded-full bg-white px-3 py-1 text-[11.5px] font-medium text-stone-800">
              Out of stock
            </span>
          </div>
        )}
      </div>
      <div className="mt-3">
        <h3 className="text-[14.5px] font-medium text-stone-900">{product.name}</h3>
        <p className="mt-0.5 text-[13.5px] text-stone-500">{priceDisplay(product)}</p>
      </div>
    </Link>
  );
}
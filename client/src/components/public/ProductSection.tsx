import { Link } from 'react-router-dom';
import { ProductCard } from './ProductCard';
import type { Product } from '../../types/product.types';

interface ProductSectionProps {
  title: string;
  subtitle?: string;
  products: Product[];
  viewAllLink?: string;
  isLoading?: boolean;
}

export function ProductSection({ title, subtitle, products, viewAllLink, isLoading }: ProductSectionProps) {
  if (!isLoading && products.length === 0) return null;

  return (
    <section className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex items-end justify-between">
        <div>
          <h2 className="font-serif text-[22px] font-medium text-stone-900 sm:text-[24px]">{title}</h2>
          {subtitle && <p className="mt-1 text-[13.5px] text-stone-500">{subtitle}</p>}
        </div>
        {viewAllLink && (
          <Link to={viewAllLink} className="hidden text-[13.5px] font-medium text-teal-700 hover:text-teal-800 sm:block">
            View all →
          </Link>
        )}
      </div>

      {isLoading ? (
        <div className="mt-6 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="aspect-square animate-pulse rounded-lg bg-stone-100" />
          ))}
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </section>
  );
}
import { useEffect, useState } from 'react';
import { getPublicProducts } from '../../services/publicProductService';
import { ProductCard } from '../../components/public/ProductCard';
import type { Product } from '../../types/product.types';

export default function ProductListPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const data = await getPublicProducts();
        setProducts(data);
      } catch {
        setError('Something went wrong loading products. Please try again.');
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const filtered = search.trim()
    ? products.filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase()))
    : products;

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-serif text-[30px] font-medium text-stone-900">Shop</h1>
          <p className="mt-1 text-[14px] text-stone-500">All our bottles, in one place.</p>
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products…"
          className="w-full max-w-xs rounded-full border border-stone-300 bg-white px-4 py-2 text-[13.5px] text-stone-900 placeholder:text-stone-400 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
        />
      </div>

      {isLoading ? (
        <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-square animate-pulse rounded-lg bg-stone-100" />
          ))}
        </div>
      ) : error ? (
        <p className="mt-10 text-[13.5px] text-red-600">{error}</p>
      ) : filtered.length === 0 ? (
        <p className="mt-10 text-[13.5px] text-stone-500">
          {search ? 'No products match your search.' : 'No products available right now.'}
        </p>
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
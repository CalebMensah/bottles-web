import { useEffect, useState } from 'react';
import { HeroCarousel, type HeroSlide } from '../../components/public/HeroCarousel';
import { ProductSection } from '../../components/public/ProductSection';
import { getPublicProducts, getTrendingProducts, getPopularProducts } from '../../services/publicProductService';
import type { Product } from '../../types/product.types';

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'slide-1',
    eyebrow: 'New collection',
    title: 'Bottles made for everyday life.',
    subtitle: 'Durable, spill-proof, and designed to go anywhere — from your desk to the trail.',
    ctaText: 'Shop the collection',
    ctaLink: '/products',
    gradient: 'bg-gradient-to-br from-teal-800 via-teal-700 to-teal-600',
  },
  {
    id: 'slide-2',
    eyebrow: 'Limited restock',
    title: 'Refill, reuse, repeat.',
    subtitle: 'Ditch single-use plastic without giving up convenience. Now back in stock.',
    ctaText: 'Browse bottles',
    ctaLink: '/products',
    gradient: 'bg-gradient-to-br from-stone-800 via-stone-700 to-stone-600',
  },
  {
    id: 'slide-3',
    eyebrow: 'Free delivery',
    title: 'Free delivery across Accra.',
    subtitle: 'On all orders over GHS 100. Fast, reliable, and doorstep-friendly.',
    ctaText: 'Start shopping',
    ctaLink: '/products',
    gradient: 'bg-gradient-to-br from-amber-800 via-amber-700 to-amber-600',
  },
];

export default function HomePage() {
  const [recentlyAdded, setRecentlyAdded] = useState<Product[]>([]);
  const [trending, setTrending] = useState<Product[]>([]);
  const [popular, setPopular] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [allProducts, trendingData, popularData] = await Promise.all([
          getPublicProducts(),
          getTrendingProducts(),
          getPopularProducts(),
        ]);

        const recent = [...allProducts]
          .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
          .slice(0, 8);

        setRecentlyAdded(recent);
        setTrending(trendingData);
        setPopular(popularData);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  return (
    <div>
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-8">
        <HeroCarousel slides={HERO_SLIDES} />
      </div>

      <ProductSection
        title="Trending now"
        subtitle="Most popular in the last 2 weeks"
        products={trending}
        viewAllLink="/products"
        isLoading={isLoading}
      />

      <ProductSection
        title="Recently added"
        subtitle="Fresh additions to the collection"
        products={recentlyAdded}
        viewAllLink="/products"
        isLoading={isLoading}
      />

      <ProductSection
        title="Popular picks"
        subtitle="Customer favorites, all-time"
        products={popular}
        viewAllLink="/products"
        isLoading={isLoading}
      />
    </div>
  );
}
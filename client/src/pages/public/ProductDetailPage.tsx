import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ChevronLeft, Check } from 'lucide-react';
import { getPublicProductById } from '../../services/publicProductService';
import { useCart } from '../../context/CartContext';
import type { Product, ProductVariant } from '../../types/product.types';

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addItem } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (!id) return;
    (async () => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await getPublicProductById(id);
        setProduct(data);
        const firstAvailable = data.product_variants.find((v) => v.is_active && v.stock_quantity > 0);
        setSelectedVariant(firstAvailable ?? data.product_variants[0] ?? null);
      } catch {
        setError('This product could not be found.');
      } finally {
        setIsLoading(false);
      }
    })();
  }, [id]);

  function handleAddToCart() {
    if (!product || !selectedVariant) return;
    const primaryImage = product.product_images.find((img) => img.is_primary) ?? product.product_images[0];
    addItem({
      productId: product.id,
      productName: product.name,
      variant: selectedVariant,
      imageUrl: primaryImage?.image_url ?? null,
    });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 2000);
  }

  if (isLoading) {
    return (
      <div className="flex justify-center py-24">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-stone-200 border-t-teal-700" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-24 text-center">
        <p className="text-[14px] text-stone-600">{error ?? 'Product not found.'}</p>
        <Link to="/products" className="mt-3 inline-block text-[13.5px] font-medium text-teal-700 hover:text-teal-800">
          Back to shop
        </Link>
      </div>
    );
  }

  const images = product.product_images.length > 0 ? product.product_images : [];
  const outOfStock = !selectedVariant || selectedVariant.stock_quantity <= 0;

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <button
        onClick={() => navigate('/products')}
        className="flex items-center gap-1 text-[13.5px] text-stone-500 hover:text-stone-800"
      >
        <ChevronLeft className="h-[15px] w-[15px]" strokeWidth={2} />
        Back to shop
      </button>

      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-2">
        {/* Images */}
        <div>
          <div className="aspect-square overflow-hidden rounded-lg bg-stone-100">
            {images.length > 0 ? (
              <img src={images[activeImageIndex]?.image_url} alt={product.name} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[13px] text-stone-400">
                No image available
              </div>
            )}
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-2">
              {images.map((img, i) => (
                <button
                  key={img.id}
                  onClick={() => setActiveImageIndex(i)}
                  className={`h-16 w-16 overflow-hidden rounded-md border-2 ${
                    i === activeImageIndex ? 'border-teal-700' : 'border-transparent'
                  }`}
                >
                  <img src={img.image_url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div>
          <h1 className="font-serif text-[28px] font-medium text-stone-900">{product.name}</h1>
          {selectedVariant && (
            <p className="mt-2 text-[19px] font-medium text-stone-800">
              GHS {selectedVariant.price.toFixed(2)}
            </p>
          )}

          {product.description && (
            <p className="mt-4 text-[14.5px] leading-relaxed text-stone-600">{product.description}</p>
          )}

          {product.product_variants.length > 0 && (
            <div className="mt-6">
              <p className="text-[13px] font-medium text-stone-700">Size</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.product_variants
                  .filter((v) => v.is_active)
                  .map((variant) => {
                    const isSelected = selectedVariant?.id === variant.id;
                    const isOut = variant.stock_quantity <= 0;
                    return (
                      <button
                        key={variant.id}
                        onClick={() => setSelectedVariant(variant)}
                        disabled={isOut}
                        className={`rounded-full border px-4 py-2 text-[13.5px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                          isSelected
                            ? 'border-teal-700 bg-teal-700 text-white'
                            : 'border-stone-300 text-stone-700 hover:border-stone-400'
                        }`}
                      >
                        {variant.size_label}
                        {isOut && ' (out of stock)'}
                      </button>
                    );
                  })}
              </div>
            </div>
          )}

          <button
            onClick={handleAddToCart}
            disabled={outOfStock}
            className="mt-8 flex w-full items-center justify-center gap-2 rounded-full bg-teal-700 px-6 py-3.5 text-[14.5px] font-medium text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-stone-300 sm:w-auto sm:px-10"
          >
            {justAdded ? (
              <>
                <Check className="h-[16px] w-[16px]" strokeWidth={2.5} />
                Added to cart
              </>
            ) : outOfStock ? (
              'Out of stock'
            ) : (
              'Add to cart'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
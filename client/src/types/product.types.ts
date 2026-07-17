export interface ProductVariant {
  id: string;
  size_label: string;
  sku: string;
  price: number;
  stock_quantity: number;
  low_stock_threshold: number;
  is_active: boolean;
}

export interface ProductImage {
  id: string;
  image_url: string;
  sort_order: number;
  is_primary: boolean;
}

export interface Product {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  product_variants: ProductVariant[];
  product_images: ProductImage[];
}

// Shape for a variant row while building the Add Product form —
// no id yet, values are strings while being typed.
export interface NewVariantInput {
  key: string; // local-only, for React list keys before it has a real id
  size_label: string;
  sku: string;
  price: string;
  stock_quantity: string;
  low_stock_threshold: string;
}

export interface ProductFormValues {
  name: string;
  description: string;
}
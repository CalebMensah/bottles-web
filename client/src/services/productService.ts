import { apiClient } from '../lib/apiClient';
import type { Product } from '../types/product.types.ts';

export async function getAdminProducts(): Promise<Product[]> {
  const { data } = await apiClient.get<Product[]>('/products/admin');
  return data;
}

export async function getProductById(id: string): Promise<Product> {
  const { data } = await apiClient.get<Product>(`/products/${id}`);
  return data;
}

export interface CreateProductVariantPayload {
  size_label: string;
  sku: string;
  price: number;
  stock_quantity: number;
  low_stock_threshold: number;
}

export async function createProduct(params: {
  name: string;
  description: string;
  variants: CreateProductVariantPayload[];
  images: File[];
}): Promise<Product> {
  const formData = new FormData();
  formData.append('name', params.name);
  formData.append('description', params.description);
  formData.append('variants', JSON.stringify(params.variants));
  params.images.forEach((file) => formData.append('images', file));

  // Do not set Content-Type manually — axios/the browser sets the
  // multipart boundary automatically when the body is a FormData instance.
  const { data } = await apiClient.post<Product>('/products', formData);
  return data;
}

export async function updateProduct(
  id: string,
  params: {
    name: string;
    description: string;
    is_active: boolean;
    removeImageIds: string[];
    newImages: File[];
  }
): Promise<Product> {
  const formData = new FormData();
  formData.append('name', params.name);
  formData.append('description', params.description);
  formData.append('is_active', String(params.is_active));
  formData.append('remove_image_ids', JSON.stringify(params.removeImageIds));
  params.newImages.forEach((file) => formData.append('images', file));

  const { data } = await apiClient.put<Product>(`/products/${id}`, formData);
  return data;
}

export async function deleteProduct(id: string): Promise<void> {
  await apiClient.delete(`/products/${id}`);
}
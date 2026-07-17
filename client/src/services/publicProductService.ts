import { apiClient } from '../lib/apiClient';
import type { Product } from '../types/product.types';

export async function getPublicProducts(): Promise<Product[]> {
  const { data } = await apiClient.get<Product[]>('/products');
  return data;
}

export async function getPublicProductById(id: string): Promise<Product> {
  const { data } = await apiClient.get<Product>(`/products/${id}`);
  return data;
}

export async function getTrendingProducts(): Promise<Product[]> {
  const { data } = await apiClient.get<Product[]>('/products/trending');
  return data;
}

export async function getPopularProducts(): Promise<Product[]> {
  const { data } = await apiClient.get<Product[]>('/products/popular');
  return data;
}
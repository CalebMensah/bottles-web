import axios, { AxiosError } from 'axios';
import type { InternalAxiosRequestConfig } from 'axios'
import { supabase } from './supabaseClient';
import type { ApiErrorShape } from '../types/auth.types';

const baseURL = import.meta.env.VITE_API_BASE_URL;

if (!baseURL) {
  throw new Error('Missing VITE_API_BASE_URL in environment.');
}

export const apiClient = axios.create({
  baseURL,
  timeout: 15000,
});

// Attach the current access token to every outgoing request, if one exists.
apiClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Normalize errors so callers always get a readable message and, where
// relevant, structured info about rate limiting.
export interface NormalizedApiError {
  message: string;
  status?: number;
  isRateLimited: boolean;
  retryAfterSeconds?: number;
}

export function normalizeApiError(err: unknown): NormalizedApiError {
  if (axios.isAxiosError(err)) {
    const axiosErr = err as AxiosError<ApiErrorShape>;
    const status = axiosErr.response?.status;
    const retryAfterHeader = axiosErr.response?.headers?.['retry-after'];

    if (status === 429) {
      return {
        message:
          axiosErr.response?.data?.error ??
          'Too many login attempts. Please wait before trying again.',
        status,
        isRateLimited: true,
        retryAfterSeconds: retryAfterHeader ? Number(retryAfterHeader) : undefined,
      };
    }

    if (!axiosErr.response) {
      return {
        message: 'Unable to reach the server. Check your connection and try again.',
        isRateLimited: false,
      };
    }

    return {
      message: axiosErr.response.data?.error ?? 'Something went wrong. Please try again.',
      status,
      isRateLimited: false,
    };
  }

  return { message: 'An unexpected error occurred.', isRateLimited: false };
}
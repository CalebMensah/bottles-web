import { apiClient } from '../lib/apiClient.ts';
import { supabase } from '../lib/supabaseClient';
import type { LoginResponse, StaffProfile } from '../types/auth.types';

export async function loginRequest(email: string, password: string): Promise<StaffProfile> {
  const { data } = await apiClient.post<LoginResponse>('/auth/login', { email, password });

  // Hand the session to the local Supabase client so it can persist it
  // and handle silent refreshes going forward.
  const { error: setSessionError } = await supabase.auth.setSession({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  });

  if (setSessionError) {
    throw new Error('Signed in, but failed to establish a local session. Please try again.');
  }

  return data.user;
}

export async function fetchMe(): Promise<StaffProfile> {
  const { data } = await apiClient.get<StaffProfile>('/auth/me');
  return data;
}

export async function logoutRequest(): Promise<void> {
  try {
    await apiClient.post('/auth/logout');
  } finally {
    // Always clear the local session, even if the server call fails,
    // so the UI can't get stuck in a logged-in-looking state.
    await supabase.auth.signOut();
  }
}
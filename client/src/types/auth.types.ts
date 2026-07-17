export type StaffRole = 'admin' | 'staff';

export interface StaffProfile {
  id: string;
  email: string;
  full_name: string;
  role: StaffRole;
}

export interface SupabaseSession {
  access_token: string;
  refresh_token: string;
  expires_at?: number;
  expires_in?: number;
  token_type: string;
}

export interface LoginResponse {
  session: SupabaseSession;
  user: StaffProfile;
}

export interface ApiErrorShape {
  error: string;
}
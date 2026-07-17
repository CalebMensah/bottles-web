import { apiClient } from '../lib/apiClient';
import type { StaffMember, CreateStaffPayload } from '../types/staff.types';
import type { StaffRole } from '../types/auth.types';

export async function getAllStaff(): Promise<StaffMember[]> {
  const { data } = await apiClient.get<StaffMember[]>('/staff');
  return data;
}

export async function setStaffActiveStatus(id: string, is_active: boolean): Promise<StaffMember> {
  const { data } = await apiClient.patch<StaffMember>(`/staff/${id}/status`, { is_active });
  return data;
}

export async function updateStaffRole(id: string, role: StaffRole): Promise<StaffMember> {
  const { data } = await apiClient.patch<StaffMember>(`/staff/${id}/role`, { role });
  return data;
}

export async function createStaff(payload: CreateStaffPayload): Promise<StaffMember> {
  const { data } = await apiClient.post<{ profile: StaffMember }>('/auth/register-staff', payload);
  return data.profile;
}
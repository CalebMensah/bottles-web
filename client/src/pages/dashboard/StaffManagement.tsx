import { useEffect, useState, useCallback } from 'react';
import {
  getAllStaff,
  setStaffActiveStatus,
  updateStaffRole,
} from '../../services/staffService';
import { normalizeApiError } from '../../lib/apiClient';
import { CreateStaffModal } from '../../components/staff/CreateStaffModal';
import { useAuth } from '../../context/AuthContext';
import type { StaffMember } from '../../types/staff.types';
import type { StaffRole } from '../../types/auth.types';

export default function StaffManagement() {
  const { user: currentUser } = useAuth();
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [rowError, setRowError] = useState<{ id: string; message: string } | null>(null);

  const loadStaff = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await getAllStaff();
      setStaff(data);
    } catch (err) {
      setLoadError(normalizeApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  async function handleToggleActive(member: StaffMember) {
    setPendingId(member.id);
    setRowError(null);
    try {
      const updated = await setStaffActiveStatus(member.id, !member.is_active);
      setStaff((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    } catch (err) {
      setRowError({ id: member.id, message: normalizeApiError(err).message });
    } finally {
      setPendingId(null);
    }
  }

  async function handleRoleChange(member: StaffMember, role: StaffRole) {
    if (role === member.role) return;
    setPendingId(member.id);
    setRowError(null);
    try {
      const updated = await updateStaffRole(member.id, role);
      setStaff((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    } catch (err) {
      setRowError({ id: member.id, message: normalizeApiError(err).message });
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[20px] font-medium text-slate-900">Staff</h1>
          <p className="mt-1 text-[13.5px] text-slate-500">
            Manage staff and administrator accounts.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="rounded-md bg-teal-600 px-3.5 py-2 text-[13.5px] font-medium text-white hover:bg-teal-700"
        >
          Add staff member
        </button>
      </div>

      <div className="mt-6 overflow-hidden rounded-lg border border-slate-200">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-teal-600" />
          </div>
        ) : loadError ? (
          <div className="px-6 py-10 text-center">
            <p className="text-[13.5px] text-red-600">{loadError}</p>
            <button
              onClick={loadStaff}
              className="mt-3 text-[13px] font-medium text-teal-700 hover:text-teal-800"
            >
              Try again
            </button>
          </div>
        ) : staff.length === 0 ? (
          <div className="px-6 py-10 text-center text-[13.5px] text-slate-500">
            No staff accounts yet.
          </div>
        ) : (
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="px-5 py-3 text-[11.5px] font-medium uppercase tracking-wide text-slate-500">Name</th>
                <th className="px-5 py-3 text-[11.5px] font-medium uppercase tracking-wide text-slate-500">Email</th>
                <th className="px-5 py-3 text-[11.5px] font-medium uppercase tracking-wide text-slate-500">Role</th>
                <th className="px-5 py-3 text-[11.5px] font-medium uppercase tracking-wide text-slate-500">Status</th>
                <th className="px-5 py-3 text-[11.5px] font-medium uppercase tracking-wide text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {staff.map((member) => {
                const isSelf = member.id === currentUser?.id;
                const isPending = pendingId === member.id;
                return (
                  <tr key={member.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60">
                    <td className="px-5 py-3.5 text-[13.5px] text-slate-800">{member.full_name}</td>
                    <td className="px-5 py-3.5 text-[13.5px] text-slate-500">{member.email}</td>
                    <td className="px-5 py-3.5">
                      <select
                        value={member.role}
                        disabled={isSelf || isPending}
                        onChange={(e) => handleRoleChange(member, e.target.value as StaffRole)}
                        className="rounded-md border border-slate-300 bg-white px-2 py-1 text-[12.5px] capitalize text-slate-700 disabled:opacity-50"
                      >
                        <option value="staff">Staff</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium ${
                          member.is_active
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                            : 'bg-slate-100 text-slate-500 ring-1 ring-slate-200'
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${member.is_active ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                        {member.is_active ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        onClick={() => handleToggleActive(member)}
                        disabled={isSelf || isPending}
                        className="text-[12.5px] font-medium text-slate-500 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                        title={isSelf ? "You can't modify your own account" : undefined}
                      >
                        {isPending ? '…' : member.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                      {rowError?.id === member.id && (
                        <p className="mt-1 text-[11.5px] text-red-600">{rowError.message}</p>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {isModalOpen && (
        <CreateStaffModal
          onClose={() => setIsModalOpen(false)}
          onCreated={(newStaff) => setStaff((prev) => [newStaff, ...prev])}
        />
      )}
    </div>
  );
}
// server/controllers/staff.controller.js
import { supabaseAdmin } from '../db/supabaseClient.js';
import { logger } from '../utils/logger.js';

// Admin: list all staff/admin accounts
export const getAllStaff = async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('staff_profiles')
    .select('id, full_name, role, created_at, is_active')
    .order('created_at', { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
};

// Admin: deactivate or reactivate a staff account (soft-disable, not delete —
// preserves their history in stock_movements/orders for audit purposes)
export const setStaffActiveStatus = async (req, res) => {
  const { id } = req.params;
  const { is_active } = req.body;

  if (id === req.staffProfile.id && is_active === false) {
    return res.status(400).json({ error: 'You cannot deactivate your own account' });
  }

  const { data, error } = await supabaseAdmin
    .from('staff_profiles')
    .update({ is_active })
    .eq('id', id)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });

  // If deactivating, also block their Supabase auth session so they can't keep using
  // an already-issued token until it naturally expires
  if (is_active === false) {
    await supabaseAdmin.auth.admin.updateUserById(id, { ban_duration: '876000h' }); // ~100 years
  } else {
    await supabaseAdmin.auth.admin.updateUserById(id, { ban_duration: 'none' });
  }

  logger.info(
    { targetStaffId: id, is_active, changedBy: req.staffProfile.id },
    'Staff account status changed'
  );

  res.json(data);
};

// Admin: change a staff member's role (staff <-> admin)
export const updateStaffRole = async (req, res) => {
  const { id } = req.params;
  const { role } = req.body;

  if (id === req.staffProfile.id) {
    return res.status(400).json({ error: 'You cannot change your own role' });
  }

  const { data, error } = await supabaseAdmin
    .from('staff_profiles')
    .update({ role })
    .eq('id', id)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });

  logger.info({ targetStaffId: id, newRole: role, changedBy: req.staffProfile.id }, 'Staff role changed');
  res.json(data);
};
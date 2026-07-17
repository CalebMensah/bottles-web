import { supabase, supabaseAdmin } from '../db/supabaseClient.js';
import { logger } from '../utils/logger.js';

// Login for staff/admin - anyone with a valid staff_profiles row
export const login = async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return res.status(401).json({ error: error.message });
  }

  const { data: profile, error: profileError } = await supabaseAdmin
    .from('staff_profiles')
    .select('id, full_name, role')
    .eq('id', data.user.id)
    .single();

  if (profileError || !profile) {
    await supabase.auth.signOut();
    return res.status(403).json({ error: 'This account has no staff access' });
  }

  logger.info({ userId: data.user.id }, 'Staff login successful');

  res.json({
    session: data.session,
    user: {
      id: data.user.id,
      email: data.user.email,
      full_name: profile.full_name,
      role: profile.role,
    },
  });
};

// Admin-only: create a new staff or admin account
export const registerStaff = async (req, res) => {
  const { email, password, full_name, role } = req.body || {};

  if (!email || !password || !full_name) {
    return res.status(400).json({ error: 'email, password, and full_name are required' });
  }

  if (role && !['admin', 'staff'].includes(role)) {
    return res.status(400).json({ error: "role must be 'admin' or 'staff'" });
  }

  const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (authError) {
    return res.status(400).json({ error: authError.message });
  }

  const { data: profile, error: profileError } = await supabaseAdmin
    .from('staff_profiles')
    .insert({
      id: authData.user.id,
      full_name,
      role: role || 'staff',
    })
    .select()
    .single();

  if (profileError) {
    // Roll back the auth user if profile creation fails
    await supabaseAdmin.auth.admin.deleteUser(authData.user.id);
    return res.status(500).json({ error: profileError.message });
  }

  logger.info({ newStaffId: profile.id, createdBy: req.staffProfile.id }, 'Staff account created');

  res.status(201).json({ message: 'Staff account created', profile });
};

// Get the logged-in staff member's own info
export const getMe = async (req, res) => {
  res.json({
    id: req.user.id,
    email: req.user.email,
    full_name: req.staffProfile.full_name,
    role: req.staffProfile.role,
  });
};

// Logout
export const logout = async (req, res) => {
  const { error } = await supabase.auth.signOut();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ message: 'Logged out successfully' });
};

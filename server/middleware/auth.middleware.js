import { supabase, supabaseAdmin } from '../db/supabaseClient.js';

// Verifies the Bearer token is valid — attaches the raw Supabase user to req.
// Does NOT check staff_profiles. Use this alone for any authenticated-user route.
export const verifyAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];

    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    req.user = user;
    next();
  } catch (err) {
    res.status(500).json({ error: 'Auth check failed', details: err.message });
  }
};

export const requireStaff = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const { data: profile, error } = await supabaseAdmin
      .from('staff_profiles')
      .select('id, full_name, role, is_active')
      .eq('id', req.user.id)
      .single();

    if (error || !profile) {
      return res.status(403).json({ error: 'Staff access required' });
    }

    if (!profile.is_active) {
      return res.status(403).json({ error: 'This account has been deactivated' });
    }

    req.staffProfile = profile;
    next();
  } catch (err) {
    res.status(500).json({ error: 'Staff check failed', details: err.message });
  }
};
// Checks the logged-in staff member is specifically an admin.
// Must run AFTER verifyAuth + requireStaff, since it relies on req.staffProfile.
export const requireAdmin = (req, res, next) => {
  if (req.staffProfile?.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};
import { useState } from 'react';
import type { FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { normalizeApiError } from '../../lib/apiClient.ts';

interface LocationState {
  from?: { pathname: string };
}

export default function StaffLogin() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);

  function validate(): boolean {
    const errors: { email?: string; password?: string } = {};
    if (!email.trim()) {
      errors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Enter a valid email address';
    }
    if (!password) {
      errors.password = 'Password is required';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
  e.preventDefault();
  setFormError(null);

  if (!validate()) return;

  setIsSubmitting(true);
  try {
    const profile = await login(email.trim(), password);
    const fallback = profile.role === 'admin' ? '/admin/dashboard' : '/staff/orders';
    const redirectTo = (location.state as LocationState)?.from?.pathname ?? fallback;
    navigate(redirectTo, { replace: true });
  } catch (err) {
    const normalized = normalizeApiError(err);
    setFormError(normalized.message);
  } finally {
    setIsSubmitting(false);
  }
}

  return (
    <div className="flex min-h-screen bg-zinc-950">
      {/* Left panel — brand / context, hidden on small screens */}
      <div className="relative hidden w-[42%] flex-col justify-between overflow-hidden bg-zinc-900 px-12 py-12 lg:flex">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)',
            backgroundSize: '38px 38px',
          }}
        />

        <div className="relative flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-teal-500/10 ring-1 ring-teal-500/30">
            <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4 text-teal-400">
              <path
                d="M9 2h6v3.2c0 .4.16.78.44 1.06l1.3 1.3c.4.4.63.95.63 1.52V20a2 2 0 0 1-2 2H8.63a2 2 0 0 1-2-2V9.08c0-.57.23-1.11.63-1.52l1.3-1.3A1.5 1.5 0 0 0 9 5.2V2Z"
                stroke="currentColor"
                strokeWidth="1.4"
              />
              <path d="M8.5 12h7" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </div>
          <span className="text-[13px] font-medium tracking-wide text-zinc-300">
            PETBOTTLE OPS
          </span>
        </div>

        <div className="relative max-w-sm">
          <h1 className="text-[26px] font-medium leading-snug text-zinc-100">
            Internal operations console
          </h1>
          <p className="mt-3 text-[14px] leading-relaxed text-zinc-500">
            Inventory, orders, and account management for staff and administrators.
            Access is limited to authorized personnel and all activity is logged.
          </p>
        </div>

        <div className="relative flex items-center gap-6 text-[12px] text-zinc-600">
          <span>© {new Date().getFullYear()} PetBottle Co.</span>
          <span className="h-1 w-1 rounded-full bg-zinc-700" />
          <span>Staff Access Only</span>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-[380px]">
          <div className="mb-8 lg:hidden">
            <span className="text-[13px] font-medium tracking-wide text-zinc-300">
              PETBOTTLE OPS
            </span>
          </div>

          <h2 className="text-[20px] font-medium text-zinc-100">Sign in</h2>
          <p className="mt-1.5 text-[13px] text-zinc-500">
            Use your staff credentials to access the console.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-4">
            {formError && (
              <div
                role="alert"
                className="rounded-md border border-red-900/50 bg-red-950/40 px-3.5 py-2.5 text-[13px] text-red-300"
              >
                {formError}
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-[12.5px] font-medium text-zinc-400">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isSubmitting}
                className={`mt-1.5 w-full rounded-md border bg-zinc-900 px-3 py-2 text-[14px] text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-1 disabled:opacity-60 ${
                  fieldErrors.email
                    ? 'border-red-800 focus:border-red-700 focus:ring-red-700'
                    : 'border-zinc-800 focus:border-teal-700 focus:ring-teal-700'
                }`}
                placeholder="you@petbottle.co"
              />
              {fieldErrors.email && (
                <p className="mt-1 text-[12px] text-red-400">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="block text-[12.5px] font-medium text-zinc-400">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => navigate('/staff/forgot-password')}
                  className="text-[12px] text-zinc-500 hover:text-teal-400"
                  tabIndex={-1}
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative mt-1.5">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isSubmitting}
                  className={`w-full rounded-md border bg-zinc-900 px-3 py-2 pr-10 text-[14px] text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-1 disabled:opacity-60 ${
                    fieldErrors.password
                      ? 'border-red-800 focus:border-red-700 focus:ring-red-700'
                      : 'border-zinc-800 focus:border-teal-700 focus:ring-teal-700'
                  }`}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                  tabIndex={-1}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1 text-[12px] text-red-400">{fieldErrors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-md bg-teal-600 px-3 py-2.5 text-[14px] font-medium text-zinc-950 transition-colors hover:bg-teal-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting && (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-zinc-900/30 border-t-zinc-950" />
              )}
              {isSubmitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p className="mt-8 text-center text-[12px] text-zinc-600">
            Access issues? Contact your system administrator.
          </p>
        </div>
      </div>
    </div>
  );
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
      <path
        d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
      <path
        d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.83 2.83M6.6 6.7C4.3 8.2 2 12 2 12s3.5 7 10 7c1.9 0 3.5-.6 4.8-1.4M9.9 4.2A9.8 9.8 0 0 1 12 4c6.5 0 10 8 10 8a17 17 0 0 1-2.7 3.9"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
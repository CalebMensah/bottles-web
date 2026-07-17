import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function Unauthorized() {
  const { user } = useAuth();

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 px-6">
      <div className="max-w-sm text-center">
        <div className="mx-auto mb-5 flex h-11 w-11 items-center justify-center rounded-full bg-red-950/40 ring-1 ring-red-900/50">
          <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5 text-red-400">
            <path
              d="M12 9v4m0 4h.01M10.3 3.9 2.7 17.3A1.5 1.5 0 0 0 4 19.5h16a1.5 1.5 0 0 0 1.3-2.2L13.7 3.9a1.5 1.5 0 0 0-2.6 0Z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <h1 className="text-[18px] font-medium text-zinc-100">Access restricted</h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-zinc-500">
          {user
            ? `Your account (${user.role}) doesn't have permission to view this page.`
            : "You don't have permission to view this page."}
        </p>
        <Link
          to="/staff/dashboard"
          className="mt-6 inline-block rounded-md bg-zinc-800 px-4 py-2 text-[13px] font-medium text-zinc-200 hover:bg-zinc-700"
        >
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
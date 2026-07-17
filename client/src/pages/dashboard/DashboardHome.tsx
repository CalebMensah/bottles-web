import { useAuth } from '../../context/AuthContext';

export default function DashboardHome() {
  const { user } = useAuth();
  return (
    <div className="p-8">
      <h1 className="text-[20px] font-medium text-zinc-100">Welcome, {user?.full_name}</h1>
      <p className="mt-1 text-[13.5px] text-zinc-500">
        Signed in as {user?.role}. Dashboard content goes here.
      </p>
    </div>
  );
}
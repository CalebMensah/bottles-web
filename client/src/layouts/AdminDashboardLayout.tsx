import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Package,
  Boxes,
  ShoppingCart,
  Receipt,
  Users,
  LogOut,
} from 'lucide-react';

const navItems = [
  { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/variants', label: 'Stock', icon: Boxes },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/receipts', label: 'Receipts', icon: Receipt },
  { to: '/admin/staff', label: 'Staff', icon: Users },
];

export default function AdminDashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/staff/login', { replace: true });
  }

  return (
    <div className="flex min-h-screen bg-white">
      <aside className="flex w-60 flex-shrink-0 flex-col justify-between border-r border-slate-200 bg-slate-50 px-4 py-6">
        <div>
          <div className="mb-1 flex items-center gap-2.5 px-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-teal-600/10 ring-1 ring-teal-600/25">
              <div className="h-2.5 w-2.5 rounded-sm bg-teal-600" />
            </div>
            <span className="text-[13px] font-semibold tracking-wide text-slate-800">
              PETBOTTLE OPS
            </span>
          </div>
          <p className="mb-6 px-2 text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Admin console
          </p>

          <nav className="space-y-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-md border-l-2 px-2.5 py-2 text-[13.5px] transition-colors ${
                      isActive
                        ? 'border-teal-600 bg-teal-600/[0.06] font-medium text-teal-700'
                        : 'border-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`
                  }
                >
                  <Icon className="h-[15px] w-[15px]" strokeWidth={2} />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-slate-200 pt-4">
          <div className="px-2">
            <p className="truncate text-[13px] font-medium text-slate-800">{user?.full_name}</p>
            <p className="text-[11.5px] capitalize text-slate-500">{user?.role}</p>
          </div>
          <button
            onClick={handleLogout}
            className="mt-3 flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-[13px] text-slate-500 hover:bg-slate-100 hover:text-red-600"
          >
            <LogOut className="h-[15px] w-[15px]" strokeWidth={2} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto bg-white">
        <Outlet />
      </main>
    </div>
  );
}
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  tone?: 'default' | 'warning';
}

export function StatCard({ label, value, icon: Icon, tone = 'default' }: StatCardProps) {
  return (
    <div className="rounded-lg border border-slate-200 p-5">
      <div className="flex items-center justify-between">
        <p className="text-[12.5px] font-medium text-slate-500">{label}</p>
        <div
          className={`flex h-7 w-7 items-center justify-center rounded-md ${
            tone === 'warning' ? 'bg-amber-50 text-amber-600' : 'bg-teal-600/10 text-teal-700'
          }`}
        >
          <Icon className="h-[15px] w-[15px]" strokeWidth={2} />
        </div>
      </div>
      <p className="mt-3 text-[24px] font-semibold text-slate-900">{value}</p>
    </div>
  );
}
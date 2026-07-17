import { useEffect, useState, useCallback } from 'react';
import {
  DollarSign,
  ShoppingCart,
  Clock,
  AlertTriangle,
  Package,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  getDashboardSummary,
  getSalesSummary,
  getStockMovementsReport,
} from '../../services/reportService';
import { normalizeApiError } from '../../lib/apiClient';
import { StatCard } from '../../components/dashboard/StatCard';
import type {
  DashboardSummary,
  SalesSummary,
  StockMovementReportRow,
} from '../../types/report.types.ts';

function formatCurrency(n: number): string {
  return `GHS ${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function daysAgoISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

const REASON_STYLES: Record<string, string> = {
  restock: 'bg-emerald-50 text-emerald-700',
  correction: 'bg-slate-100 text-slate-600',
  damage: 'bg-red-50 text-red-700',
  return: 'bg-amber-50 text-amber-700',
  sale: 'bg-teal-50 text-teal-700',
};

export default function AdminOverview() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [isLoadingSummary, setIsLoadingSummary] = useState(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const [fromDate, setFromDate] = useState(daysAgoISO(7));
  const [toDate, setToDate] = useState(todayISO());
  const [sales, setSales] = useState<SalesSummary | null>(null);
  const [isLoadingSales, setIsLoadingSales] = useState(true);
  const [salesError, setSalesError] = useState<string | null>(null);

  const [movements, setMovements] = useState<StockMovementReportRow[]>([]);
  const [isLoadingMovements, setIsLoadingMovements] = useState(true);
  const [movementsError, setMovementsError] = useState<string | null>(null);
  const [reasonFilter, setReasonFilter] = useState('');

  useEffect(() => {
    (async () => {
      setIsLoadingSummary(true);
      setSummaryError(null);
      try {
        setSummary(await getDashboardSummary());
      } catch (err) {
        setSummaryError(normalizeApiError(err).message);
      } finally {
        setIsLoadingSummary(false);
      }
    })();
  }, []);

  const loadSales = useCallback(async () => {
    setIsLoadingSales(true);
    setSalesError(null);
    try {
      setSales(await getSalesSummary(fromDate, toDate));
    } catch (err) {
      setSalesError(normalizeApiError(err).message);
    } finally {
      setIsLoadingSales(false);
    }
  }, [fromDate, toDate]);

  useEffect(() => {
    loadSales();
  }, [loadSales]);

  const loadMovements = useCallback(async () => {
    setIsLoadingMovements(true);
    setMovementsError(null);
    try {
      const data = await getStockMovementsReport({
        reason: reasonFilter || undefined,
        from: fromDate,
        to: toDate,
      });
      setMovements(data.slice(0, 25));
    } catch (err) {
      setMovementsError(normalizeApiError(err).message);
    } finally {
      setIsLoadingMovements(false);
    }
  }, [reasonFilter, fromDate, toDate]);

  useEffect(() => {
    loadMovements();
  }, [loadMovements]);

  const staffBreakdown = sales ? Object.values(sales.by_staff).sort((a, b) => b.revenue - a.revenue) : [];

  return (
    <div className="p-8">
      <h1 className="text-[20px] font-medium text-slate-900">Overview</h1>
      <p className="mt-1 text-[13.5px] text-slate-500">Shop performance and activity at a glance.</p>

      {/* Stat cards */}
      {summaryError ? (
        <div className="mt-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
          {summaryError}
        </div>
      ) : isLoadingSummary || !summary ? (
        <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-[104px] animate-pulse rounded-lg border border-slate-200 bg-slate-50" />
          ))}
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-5">
          <StatCard label="Today's revenue" value={formatCurrency(summary.today_revenue)} icon={DollarSign} />
          <StatCard label="Today's orders" value={String(summary.today_order_count)} icon={ShoppingCart} />
          <StatCard label="Pending orders" value={String(summary.pending_orders)} icon={Clock} />
          <StatCard
            label="Low stock variants"
            value={String(summary.low_stock_variants)}
            icon={AlertTriangle}
            tone={summary.low_stock_variants > 0 ? 'warning' : 'default'}
          />
          <StatCard label="Active products" value={String(summary.active_products)} icon={Package} />
        </div>
      )}

      {/* Date range control shared by sales + movements */}
      <div className="mt-8 flex items-center gap-2">
        <label className="text-[12.5px] font-medium text-slate-600">From</label>
        <input
          type="date"
          value={fromDate}
          max={toDate}
          onChange={(e) => setFromDate(e.target.value)}
          className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[13px] text-slate-700 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
        />
        <label className="text-[12.5px] font-medium text-slate-600">To</label>
        <input
          type="date"
          value={toDate}
          min={fromDate}
          max={todayISO()}
          onChange={(e) => setToDate(e.target.value)}
          className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[13px] text-slate-700 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
        />
      </div>

      {/* Sales summary */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 p-5">
          <h2 className="text-[14px] font-medium text-slate-800">Revenue by staff</h2>
          {isLoadingSales ? (
            <div className="mt-4 flex items-center justify-center py-10">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-teal-600" />
            </div>
          ) : salesError ? (
            <p className="mt-4 text-[13px] text-red-600">{salesError}</p>
          ) : staffBreakdown.length === 0 ? (
            <p className="mt-4 text-[13px] text-slate-400">No sales recorded in this range.</p>
          ) : (
            <div className="mt-4 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={staffBreakdown} layout="vertical" margin={{ left: 8, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={(v) => `GHS ${v}`} />
                  <YAxis
                    type="category"
                    dataKey="staff_name"
                    width={90}
                    tick={{ fontSize: 11.5, fill: '#334155' }}
                  />
                  <Tooltip
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{ fontSize: 12.5, borderRadius: 6, borderColor: '#e2e8f0' }}
                  />
                  <Bar dataKey="revenue" fill="#0d9488" radius={[0, 4, 4, 0]} barSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 p-5">
          <h2 className="text-[14px] font-medium text-slate-800">Revenue by channel</h2>
          {isLoadingSales ? (
            <div className="mt-4 flex items-center justify-center py-10">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-teal-600" />
            </div>
          ) : salesError ? (
            <p className="mt-4 text-[13px] text-red-600">{salesError}</p>
          ) : sales ? (
            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between rounded-md bg-slate-50 px-4 py-3">
                <div>
                  <p className="text-[13px] font-medium text-slate-700">Online</p>
                  <p className="text-[11.5px] text-slate-500">{sales.by_channel.online.count} orders</p>
                </div>
                <p className="text-[14px] font-medium text-slate-900">
                  {formatCurrency(sales.by_channel.online.revenue)}
                </p>
              </div>
              <div className="flex items-center justify-between rounded-md bg-slate-50 px-4 py-3">
                <div>
                  <p className="text-[13px] font-medium text-slate-700">Offline</p>
                  <p className="text-[11.5px] text-slate-500">{sales.by_channel.offline.count} orders</p>
                </div>
                <p className="text-[14px] font-medium text-slate-900">
                  {formatCurrency(sales.by_channel.offline.revenue)}
                </p>
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 pt-3">
                <p className="text-[13px] font-medium text-slate-600">Total ({sales.total_orders} orders)</p>
                <p className="text-[15px] font-semibold text-slate-900">{formatCurrency(sales.total_revenue)}</p>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Stock movements — audit log */}
      <div className="mt-4 rounded-lg border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-[14px] font-medium text-slate-800">Stock movements</h2>
          <select
            value={reasonFilter}
            onChange={(e) => setReasonFilter(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[12.5px] text-slate-700 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
          >
            <option value="">All reasons</option>
            <option value="restock">Restock</option>
            <option value="correction">Correction</option>
            <option value="damage">Damage / loss</option>
            <option value="return">Customer return</option>
            <option value="sale">Sale</option>
          </select>
        </div>

        {isLoadingMovements ? (
          <div className="flex items-center justify-center py-12">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-teal-600" />
          </div>
        ) : movementsError ? (
          <p className="px-5 py-8 text-center text-[13px] text-red-600">{movementsError}</p>
        ) : movements.length === 0 ? (
          <p className="px-5 py-8 text-center text-[13px] text-slate-400">No stock movements in this range.</p>
        ) : (
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50">
                <th className="px-5 py-2.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">Variant</th>
                <th className="px-5 py-2.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">Change</th>
                <th className="px-5 py-2.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">Reason</th>
                <th className="px-5 py-2.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">Staff</th>
                <th className="px-5 py-2.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">Date</th>
              </tr>
            </thead>
            <tbody>
              {movements.map((m) => (
                <tr key={m.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-5 py-3 text-[13px] text-slate-700">
                    {m.product_variants?.products?.name ?? '—'}
                    <span className="ml-1.5 text-slate-400">{m.product_variants?.size_label}</span>
                  </td>
                  <td className={`px-5 py-3 text-[13px] font-medium ${m.change_amount >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                    {m.change_amount >= 0 ? '+' : ''}{m.change_amount}
                  </td>
                  <td className="px-5 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${REASON_STYLES[m.reason] ?? 'bg-slate-100 text-slate-600'}`}>
                      {m.reason}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-[13px] text-slate-500">{m.staff_profiles?.full_name ?? '—'}</td>
                  <td className="px-5 py-3 text-[12.5px] text-slate-500">
                    {new Date(m.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
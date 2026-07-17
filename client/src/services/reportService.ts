import { apiClient } from '../lib/apiClient';
import type {
  DashboardSummary,
  SalesSummary,
  StockMovementReportRow,
  StockMovementFilters,
} from '../types/report.types';

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const { data } = await apiClient.get<DashboardSummary>('/reports/dashboard');
  return data;
}

export async function getSalesSummary(from?: string, to?: string): Promise<SalesSummary> {
  const { data } = await apiClient.get<SalesSummary>('/reports/sales-summary', {
    params: { from, to },
  });
  return data;
}

export async function getStockMovementsReport(
  filters: StockMovementFilters
): Promise<StockMovementReportRow[]> {
  const { data } = await apiClient.get<StockMovementReportRow[]>('/reports/stock-movements', {
    params: filters,
  });
  return data;
}
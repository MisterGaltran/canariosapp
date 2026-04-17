import { Bird, BirdStatus } from '../types/bird';
import { Expense, ExpenseCategory, EXPENSE_CATEGORY_LABELS } from '../types/expense';
import { tsToDate } from '../services/birdsService';

export interface MonthlyBuckets {
  // chave "YYYY-MM"
  nascimentos: Record<string, number>;
  vendas: Record<string, number>;
  obitos: Record<string, number>;
  fugas: Record<string, number>;
  roubos: Record<string, number>;
}

function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

function emptyBuckets(): MonthlyBuckets {
  return {
    nascimentos: {},
    vendas: {},
    obitos: {},
    fugas: {},
    roubos: {},
  };
}

function inc(rec: Record<string, number>, key: string) {
  rec[key] = (rec[key] ?? 0) + 1;
}

export function computeMonthlyReport(birds: Bird[], year: number): MonthlyBuckets {
  const buckets = emptyBuckets();
  const yearPrefix = `${year}-`;

  for (const b of birds) {
    if (b.birthDate.startsWith(yearPrefix)) {
      inc(buckets.nascimentos, monthKey(b.birthDate));
    }

    const changedAt = tsToDate(b.statusChangedAt);
    if (changedAt && changedAt.getUTCFullYear() === year) {
      const k = `${year}-${String(changedAt.getUTCMonth() + 1).padStart(2, '0')}`;
      switch (b.status) {
        case BirdStatus.Vendido: inc(buckets.vendas, k); break;
        case BirdStatus.Obito: inc(buckets.obitos, k); break;
        case BirdStatus.Fuga: inc(buckets.fugas, k); break;
        case BirdStatus.Roubo: inc(buckets.roubos, k); break;
      }
    }
  }
  return buckets;
}

export interface YearTotals {
  nascimentos: number;
  vendas: number;
  obitos: number;
  fugas: number;
  roubos: number;
}

export function sumYear(b: MonthlyBuckets): YearTotals {
  const sum = (r: Record<string, number>) => Object.values(r).reduce((a, x) => a + x, 0);
  return {
    nascimentos: sum(b.nascimentos),
    vendas: sum(b.vendas),
    obitos: sum(b.obitos),
    fugas: sum(b.fugas),
    roubos: sum(b.roubos),
  };
}

export const MONTH_LABELS_BR = [
  'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
  'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez',
];

export function getAvailableYears(birds: Bird[]): number[] {
  const years = new Set<number>();
  for (const b of birds) {
    const y = Number(b.birthDate.slice(0, 4));
    if (!Number.isNaN(y)) years.add(y);
    const ch = tsToDate(b.statusChangedAt);
    if (ch) years.add(ch.getUTCFullYear());
    if (b.saleInfo?.saleDate) {
      const sy = Number(b.saleInfo.saleDate.slice(0, 4));
      if (!Number.isNaN(sy)) years.add(sy);
    }
  }
  years.add(new Date().getUTCFullYear());
  return Array.from(years).sort((a, b) => b - a);
}

export interface FinancialReport {
  monthlyRevenue: Record<string, number>; // "YYYY-MM" → BRL total
  monthlyCount: Record<string, number>;   // vendas no mês
  totalRevenue: number;
  totalSales: number;
  averagePrice: number;
  topSale: { price: number; buyer?: string; date: string; ringLabel: string } | null;
}

export function computeFinancialReport(birds: Bird[], year: number): FinancialReport {
  const monthlyRevenue: Record<string, number> = {};
  const monthlyCount: Record<string, number> = {};
  let totalRevenue = 0;
  let totalSales = 0;
  let topSale: FinancialReport['topSale'] = null;
  const yearPrefix = `${year}-`;

  for (const b of birds) {
    const s = b.saleInfo;
    if (!s || !s.saleDate.startsWith(yearPrefix)) continue;
    const mk = s.saleDate.slice(0, 7);
    monthlyRevenue[mk] = (monthlyRevenue[mk] ?? 0) + s.price;
    monthlyCount[mk] = (monthlyCount[mk] ?? 0) + 1;
    totalRevenue += s.price;
    totalSales += 1;
    const ringLabel = `${b.ringData.clubCode}-${b.ringData.sequential}/${b.ringData.year}`;
    if (!topSale || s.price > topSale.price) {
      topSale = { price: s.price, buyer: s.buyerName, date: s.saleDate, ringLabel };
    }
  }

  return {
    monthlyRevenue,
    monthlyCount,
    totalRevenue,
    totalSales,
    averagePrice: totalSales > 0 ? totalRevenue / totalSales : 0,
    topSale,
  };
}

export function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export interface ExpenseReport {
  monthlyExpense: Record<string, number>;     // "YYYY-MM" → BRL
  totalExpense: number;
  byCategory: Partial<Record<ExpenseCategory, number>>;
  topCategory: { label: string; amount: number } | null;
}

export function computeExpenseReport(expenses: Expense[], year: number): ExpenseReport {
  const monthlyExpense: Record<string, number> = {};
  const byCategory: Partial<Record<ExpenseCategory, number>> = {};
  let totalExpense = 0;
  const yearPrefix = `${year}-`;

  for (const e of expenses) {
    if (!e.date.startsWith(yearPrefix)) continue;
    const mk = e.date.slice(0, 7);
    monthlyExpense[mk] = (monthlyExpense[mk] ?? 0) + e.amount;
    byCategory[e.category] = (byCategory[e.category] ?? 0) + e.amount;
    totalExpense += e.amount;
  }

  let topCategory: ExpenseReport['topCategory'] = null;
  for (const [cat, amount] of Object.entries(byCategory) as Array<[ExpenseCategory, number]>) {
    if (!topCategory || amount > topCategory.amount) {
      topCategory = { label: EXPENSE_CATEGORY_LABELS[cat], amount };
    }
  }

  return { monthlyExpense, totalExpense, byCategory, topCategory };
}

export interface IncomeStatement {
  revenue: number;
  expense: number;
  profit: number;
  margin: number;            // lucro / receita (0 se receita == 0)
}

export function computeIncomeStatement(
  totalRevenue: number,
  totalExpense: number,
): IncomeStatement {
  const profit = totalRevenue - totalExpense;
  const margin = totalRevenue > 0 ? profit / totalRevenue : 0;
  return { revenue: totalRevenue, expense: totalExpense, profit, margin };
}

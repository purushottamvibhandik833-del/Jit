import { CURRENCIES, CurrencyCode, Timeframe, Transaction } from '../types/bakery';

export function formatCurrency(amount: number, currency: CurrencyCode, compact = false): string {
  const cfg = CURRENCIES[currency];
  if (compact && currency === 'INR') {
    const abs = Math.abs(amount);
    const sign = amount < 0 ? '-' : '';
    if (abs >= 100000) {
      const lakhs = abs / 100000;
      return `${sign}${cfg.symbol}${lakhs >= 10 ? lakhs.toFixed(0) : lakhs.toFixed(1).replace(/\.0$/, '')}L`;
    }
    if (abs >= 1000) {
      return `${sign}${cfg.symbol}${Math.round(abs / 1000)}k`;
    }
    return `${sign}${cfg.symbol}${Math.round(abs)}`;
  }
  return new Intl.NumberFormat(cfg.locale, {
    style: 'currency',
    currency: cfg.code,
    notation: compact && Math.abs(amount) >= 10000 ? 'compact' : 'standard',
    minimumFractionDigits: compact && Math.abs(amount) >= 10000 ? 1 : 2,
    maximumFractionDigits: compact && Math.abs(amount) >= 10000 ? 1 : 2,
  }).format(amount);
}

export function formatWholeCurrency(amount: number, currency: CurrencyCode): string {
  const cfg = CURRENCIES[currency];
  return new Intl.NumberFormat(cfg.locale, {
    style: 'currency',
    currency: cfg.code,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatShortDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) return dateStr;
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDayMonth(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) return dateStr;
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatMonthLabel(yearMonth: string): string {
  const [year, month] = yearMonth.split('-').map(Number);
  if (!year || !month) return yearMonth;
  const date = new Date(year, month - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

export function formatFullMonthLabel(yearMonth: string): string {
  const [year, month] = yearMonth.split('-').map(Number);
  if (!year || !month) return yearMonth;
  const date = new Date(year, month - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getReferenceDate(transactions: Transaction[]): Date {
  // Anchor relative to the latest transaction date if today is earlier/later, or real today
  const now = new Date();
  if (transactions.length === 0) return now;
  const nowISO = getTodayISO();
  const currentMonthPrefix = nowISO.slice(0, 7);
  const hasCurrentMonth = transactions.some((t) => t.date.startsWith(currentMonthPrefix));
  if (hasCurrentMonth) return now;
  // Otherwise anchor to the latest transaction's date
  const latest = transactions.reduce((max, t) => (t.date > max ? t.date : max), transactions[0].date);
  const [y, m, d] = latest.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface DateRange {
  start: string | null; // inclusive YYYY-MM-DD
  end: string | null; // inclusive YYYY-MM-DD
  prevStart: string | null;
  prevEnd: string | null;
  label: string;
}

export function getTimeframeRange(timeframe: Timeframe, referenceDate: Date): DateRange {
  const y = referenceDate.getFullYear();
  const m = referenceDate.getMonth(); // 0-indexed

  switch (timeframe) {
    case 'this-month': {
      const start = new Date(y, m, 1);
      const end = new Date(y, m + 1, 0);
      const prevStart = new Date(y, m - 1, 1);
      const prevEnd = new Date(y, m, 0);
      return {
        start: toISODate(start),
        end: toISODate(end),
        prevStart: toISODate(prevStart),
        prevEnd: toISODate(prevEnd),
        label: start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      };
    }
    case 'last-month': {
      const start = new Date(y, m - 1, 1);
      const end = new Date(y, m, 0);
      const prevStart = new Date(y, m - 2, 1);
      const prevEnd = new Date(y, m - 1, 0);
      return {
        start: toISODate(start),
        end: toISODate(end),
        prevStart: toISODate(prevStart),
        prevEnd: toISODate(prevEnd),
        label: start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      };
    }
    case 'this-quarter': {
      const qStartMonth = Math.floor(m / 3) * 3;
      const qNum = Math.floor(m / 3) + 1;
      const start = new Date(y, qStartMonth, 1);
      const end = new Date(y, qStartMonth + 3, 0);
      const prevStart = new Date(y, qStartMonth - 3, 1);
      const prevEnd = new Date(y, qStartMonth, 0);
      return {
        start: toISODate(start),
        end: toISODate(end),
        prevStart: toISODate(prevStart),
        prevEnd: toISODate(prevEnd),
        label: `Q${qNum} ${y}`,
      };
    }
    case 'this-year': {
      const start = new Date(y, 0, 1);
      const end = new Date(y, 11, 31);
      const prevStart = new Date(y - 1, 0, 1);
      const prevEnd = new Date(y - 1, 11, 31);
      return {
        start: toISODate(start),
        end: toISODate(end),
        prevStart: toISODate(prevStart),
        prevEnd: toISODate(prevEnd),
        label: `Full Year ${y}`,
      };
    }
    case 'all-time':
      return {
        start: null,
        end: null,
        prevStart: null,
        prevEnd: null,
        label: 'All recorded entries',
      };
  }
}

export function filterByDateRange(
  transactions: Transaction[],
  start: string | null,
  end: string | null
): Transaction[] {
  return transactions.filter((t) => {
    if (start && t.date < start) return false;
    if (end && t.date > end) return false;
    return true;
  });
}

export function computeSummary(transactions: Transaction[]) {
  let income = 0;
  let expenses = 0;
  let incomeCount = 0;
  let expenseCount = 0;

  for (const t of transactions) {
    if (t.type === 'income') {
      income += t.amount;
      incomeCount += 1;
    } else {
      expenses += t.amount;
      expenseCount += 1;
    }
  }

  const net = income - expenses;
  const margin = income > 0 ? (net / income) * 100 : 0;

  return {
    income,
    expenses,
    net,
    margin,
    incomeCount,
    expenseCount,
    totalCount: transactions.length,
  };
}

export function percentDelta(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

export function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTransactionsToCsv(transactions: Transaction[], filename: string): void {
  const headers = [
    'Date',
    'Type',
    'Description',
    'Category',
    'Amount',
    'Counterparty',
    'Payment Method',
    'Reference',
    'Notes',
  ];

  const rows = transactions.map((t) => [
    t.date,
    t.type === 'income' ? 'Income' : 'Expense',
    t.description,
    t.category,
    t.type === 'income' ? t.amount.toFixed(2) : (-t.amount).toFixed(2),
    t.counterparty,
    t.paymentMethod,
    t.reference,
    t.notes,
  ]);

  const csvContent = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportJsonBackup(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tx-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

import React, { useMemo, useRef, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Printer, RotateCcw, Trash2, Upload } from 'lucide-react';
import {
  BakerySettings,
  CURRENCIES,
  CurrencyCode,
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  INCOME_CATEGORIES,
  IncomeCategory,
  Transaction,
} from '../types/bakery';
import {
  computeSummary,
  exportJsonBackup,
  exportTransactionsToCsv,
  formatCurrency,
  formatFullMonthLabel,
  formatMonthLabel,
  formatWholeCurrency,
} from '../utils/format';

interface ReportsViewProps {
  transactions: Transaction[];
  settings: BakerySettings;
  onUpdateSettings: (next: BakerySettings) => void;
  onImportTransactions: (imported: Transaction[]) => void;
  onRequestResetSample: () => void;
  onRequestClearAll: () => void;
}

export function ReportsView({
  transactions,
  settings,
  onUpdateSettings,
  onImportTransactions,
  onRequestResetSample,
  onRequestClearAll,
}: ReportsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    for (const tx of transactions) set.add(tx.date.slice(0, 7));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  const [selectedMonth, setSelectedMonth] = useState<string>(
    availableMonths[0] || new Date().toISOString().slice(0, 7)
  );

  React.useEffect(() => {
    if (availableMonths.length > 0 && !availableMonths.includes(selectedMonth)) {
      setSelectedMonth(availableMonths[0]);
    }
  }, [availableMonths, selectedMonth]);

  const monthTransactions = useMemo(
    () => transactions.filter((tx) => tx.date.startsWith(selectedMonth)),
    [transactions, selectedMonth]
  );

  const monthSummary = useMemo(() => computeSummary(monthTransactions), [monthTransactions]);

  const incomeLines = useMemo(() => {
    const map = new Map<IncomeCategory, number>();
    for (const cat of INCOME_CATEGORIES) map.set(cat, 0);
    for (const tx of monthTransactions) {
      if (tx.type === 'income') {
        map.set(tx.category as IncomeCategory, (map.get(tx.category as IncomeCategory) || 0) + tx.amount);
      }
    }
    return INCOME_CATEGORIES.map((category) => ({
      category,
      amount: map.get(category) || 0,
    }));
  }, [monthTransactions]);

  const expenseLines = useMemo(() => {
    const map = new Map<ExpenseCategory, number>();
    for (const cat of EXPENSE_CATEGORIES) map.set(cat, 0);
    for (const tx of monthTransactions) {
      if (tx.type === 'expense') {
        map.set(tx.category as ExpenseCategory, (map.get(tx.category as ExpenseCategory) || 0) + tx.amount);
      }
    }
    return EXPENSE_CATEGORIES.map((category) => {
      const actual = map.get(category) || 0;
      const budget = settings.budgets[category] || 0;
      const pct = budget > 0 ? (actual / budget) * 100 : 0;
      return {
        category,
        actual,
        budget,
        pct,
      };
    });
  }, [monthTransactions, settings.budgets]);

  const monthlySeries = useMemo(() => {
    const map = new Map<string, { month: string; label: string; income: number; expenses: number; net: number }>();
    for (const tx of transactions) {
      const m = tx.date.slice(0, 7);
      const entry = map.get(m) || { month: m, label: formatMonthLabel(m), income: 0, expenses: 0, net: 0 };
      if (tx.type === 'income') {
        entry.income += tx.amount;
      } else {
        entry.expenses += tx.amount;
      }
      entry.net = entry.income - entry.expenses;
      map.set(m, entry);
    }
    return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month));
  }, [transactions]);

  const handleBudgetChange = (cat: ExpenseCategory, rawValue: string) => {
    const val = Math.max(0, Number(rawValue) || 0);
    onUpdateSettings({
      ...settings,
      budgets: {
        ...settings.budgets,
        [cat]: val,
      },
    });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const list = Array.isArray(parsed) ? parsed : parsed?.transactions;
        if (!Array.isArray(list)) {
          setImportError('Backup file must contain a JSON array of transactions.');
          return;
        }
        const valid = list.filter(
          (item): item is Transaction =>
            item &&
            typeof item.date === 'string' &&
            (item.type === 'income' || item.type === 'expense') &&
            typeof item.amount === 'number' &&
            Number.isFinite(item.amount) &&
            item.amount >= 0 &&
            typeof item.description === 'string'
        );
        if (valid.length === 0) {
          setImportError('No valid bakery transactions found in that file.');
          return;
        }
        onImportTransactions(valid);
      } catch {
        setImportError('Could not read that file. Please choose a valid JSON backup.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#33292e]">
            Reports, budgets & settings
          </h1>
          <p className="text-sm text-[#6c5e65] mt-1">
            Review monthly profit and loss statements, track expense budgets, and manage bakery backups.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          {availableMonths.length > 0 && (
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Select report month"
              className="px-3 py-2 text-xs font-medium text-[#33292e] bg-[#fffdfb] border border-[#e3d4da] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#c07a8a]/30"
            >
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {formatFullMonthLabel(m)}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#4d3f46] bg-[#fffdfb] border border-[#e3d4da] rounded-lg hover:bg-[#f9eff3] transition-colors whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" />
            Print report
          </button>
        </div>
      </div>

      {/* Profit & Loss Statement + Monthly Budgets */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* P&L Statement */}
        <section className="xl:col-span-6 bg-[#fffdfb] border border-[#eae0dc] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#efe6e2] bg-[#faf3f5] flex items-baseline justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#33292e]">Profit & loss statement</h2>
              <p className="text-xs text-[#7e6f77] mt-0.5">
                {settings.bakeryName} · {formatFullMonthLabel(selectedMonth)}
              </p>
            </div>
            <span className="font-mono text-xs text-[#7e6f77] tabular-nums">
              {monthTransactions.length} entries
            </span>
          </div>

          <div className="px-6 py-4 space-y-5 text-sm">
            <div>
              <h3 className="text-xs font-semibold text-[#5a7d6d] mb-2">Income by channel</h3>
              <dl className="divide-y divide-[#f3ebee]">
                {incomeLines.map((row) => (
                  <div key={row.category} className="py-2 flex items-center justify-between gap-4">
                    <dt className="text-[#594c53]">{row.category}</dt>
                    <dd className="font-mono tabular-nums text-[#33292e]">
                      {formatCurrency(row.amount, settings.currency)}
                    </dd>
                  </div>
                ))}
                <div className="py-2.5 flex items-center justify-between gap-4 font-semibold border-t border-[#e5d8de]">
                  <dt className="text-[#33292e]">Total Income</dt>
                  <dd className="font-mono tabular-nums text-[#2f6f55]">
                    {formatCurrency(monthSummary.income, settings.currency)}
                  </dd>
                </div>
              </dl>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[#9a6056] mb-2">Operating expenses</h3>
              <dl className="divide-y divide-[#f3ebee]">
                {expenseLines.map((row) => (
                  <div key={row.category} className="py-2 flex items-center justify-between gap-4">
                    <dt className="text-[#594c53]">{row.category}</dt>
                    <dd className="font-mono tabular-nums text-[#33292e]">
                      {formatCurrency(row.actual, settings.currency)}
                    </dd>
                  </div>
                ))}
                <div className="py-2.5 flex items-center justify-between gap-4 font-semibold border-t border-[#e5d8de]">
                  <dt className="text-[#33292e]">Total Expenses</dt>
                  <dd className="font-mono tabular-nums text-[#a84a3e]">
                    {formatCurrency(monthSummary.expenses, settings.currency)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="pt-3 border-t-2 border-[#d4c0c9] flex items-baseline justify-between gap-4">
              <div>
                <p className="font-semibold text-[#33292e]">Net Operating Profit</p>
                <p className="text-xs text-[#7e6f77]">
                  Margin: {monthSummary.income > 0 ? `${monthSummary.margin.toFixed(1)}%` : '0.0%'}
                </p>
              </div>
              <p
                className={`font-mono text-xl font-semibold tabular-nums ${
                  monthSummary.net >= 0 ? 'text-[#2f6f55]' : 'text-[#a84a3e]'
                }`}
              >
                {monthSummary.net >= 0 ? '+' : ''}
                {formatCurrency(monthSummary.net, settings.currency)}
              </p>
            </div>
          </div>
        </section>

        {/* Editable Monthly Budgets */}
        <section className="xl:col-span-6 bg-[#fffdfb] border border-[#eae0dc] rounded-xl overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-[#efe6e2] bg-[#faf3f5]">
            <h2 className="text-lg font-semibold text-[#33292e]">Monthly expense budgets</h2>
            <p className="text-xs text-[#7e6f77] mt-0.5">
              Compare {formatFullMonthLabel(selectedMonth)} spending against adjustable monthly targets
            </p>
          </div>

          <div className="px-6 py-4 space-y-4 flex-1">
            {expenseLines.map((row) => {
              const isOver = row.budget > 0 && row.actual > row.budget;
              const isNear = row.budget > 0 && !isOver && row.pct >= 85;
              const statusText =
                row.budget <= 0
                  ? 'No target set'
                  : isOver
                  ? 'Over budget'
                  : isNear
                  ? 'Near limit'
                  : 'Within budget';
              const statusColor = isOver
                ? 'text-[#a84a3e]'
                : isNear
                ? 'text-[#9b6b34]'
                : 'text-[#2f6f55]';
              const barColor = isOver
                ? 'bg-[#e8958e]'
                : isNear
                ? 'bg-[#f2be86]'
                : 'bg-[#7ec4a7]';

              return (
                <div key={row.category} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-medium text-[#473a40] truncate">{row.category}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono tabular-nums text-[#6c5e65]">
                        {formatWholeCurrency(row.actual, settings.currency)} /
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="1000"
                        value={row.budget}
                        onChange={(e) => handleBudgetChange(row.category, e.target.value)}
                        aria-label={`Monthly budget for ${row.category}`}
                        className="w-24 px-2 py-1 text-xs font-mono tabular-nums text-right bg-[#faf4f6] border border-[#e6d8de] rounded focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#c07a8a]/30"
                      />
                    </div>
                  </div>
                  <div className="h-2 w-full bg-[#f4eaee] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${Math.min(row.pct, 100)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className={`font-medium ${statusColor}`}>{statusText}</span>
                    <span className="font-mono tabular-nums text-[#87777f]">
                      {row.budget > 0 ? `${row.pct.toFixed(0)}% used` : '—'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Multi-Month Performance Table + Chart */}
      <section className="bg-[#fffdfb] border border-[#eae0dc] rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#33292e]">Monthly cashflow history</h2>
            <p className="text-xs text-[#7e6f77] mt-0.5">
              Side-by-side revenue, cost, and net profit across every recorded month
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#6c5e65]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#7ec4a7]" aria-hidden="true" />
              Income
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#f2a68d]" aria-hidden="true" />
              Expenses
            </span>
          </div>
        </div>

        {monthlySeries.length > 0 ? (
          <>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlySeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={6}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#efe6e2" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#7e6f77', fontSize: 12 }}
                    axisLine={{ stroke: '#eae0dc' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#7e6f77', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    width={68}
                    tickFormatter={(v) => formatCurrency(Number(v), settings.currency, true)}
                  />
                  <Tooltip
                    cursor={{ fill: '#f8f1f4' }}
                    content={({ active, payload, label }) => {
                      if (!active || !payload || !payload.length) return null;
                      const row = payload[0].payload as (typeof monthlySeries)[number];
                      return (
                        <div className="bg-[#3a2d33] text-[#fcf7f8] rounded-lg px-3.5 py-2.5 shadow-lg text-xs space-y-1">
                          <p className="font-semibold text-[#f3e6eb] pb-1 border-b border-[#524049]">{label}</p>
                          <div className="flex justify-between gap-6">
                            <span className="text-[#dbcad1]">Income</span>
                            <span className="font-mono tabular-nums text-[#a6e3c9]">
                              {formatCurrency(row.income, settings.currency)}
                            </span>
                          </div>
                          <div className="flex justify-between gap-6">
                            <span className="text-[#dbcad1]">Expenses</span>
                            <span className="font-mono tabular-nums text-[#f9c5b4]">
                              {formatCurrency(row.expenses, settings.currency)}
                            </span>
                          </div>
                          <div className="flex justify-between gap-6 pt-1 border-t border-[#524049]">
                            <span className="text-[#fcf7f8] font-medium">Net</span>
                            <span className={`font-mono tabular-nums font-medium ${row.net >= 0 ? 'text-[#c2eedb]' : 'text-[#fab3b3]'}`}>
                              {row.net >= 0 ? '+' : ''}
                              {formatCurrency(row.net, settings.currency)}
                            </span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="income" fill="#7ec4a7" radius={[5, 5, 0, 0]} maxBarSize={40} />
                  <Bar dataKey="expenses" fill="#f2a68d" radius={[5, 5, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#e5d8de] text-xs font-medium text-[#7e6f77]">
                    <th className="py-2 pr-4">Month</th>
                    <th className="py-2 px-4 text-right">Income</th>
                    <th className="py-2 px-4 text-right">Expenses</th>
                    <th className="py-2 px-4 text-right">Net Profit</th>
                    <th className="py-2 pl-4 text-right">Margin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f3ebee]">
                  {[...monthlySeries].reverse().map((row) => {
                    const margin = row.income > 0 ? (row.net / row.income) * 100 : 0;
                    return (
                      <tr key={row.month} className="hover:bg-[#fcf5f7] transition-colors">
                        <td className="py-2.5 pr-4 font-medium text-[#33292e]">
                          {formatFullMonthLabel(row.month)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#2f6f55]">
                          {formatCurrency(row.income, settings.currency)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#a84a3e]">
                          {formatCurrency(row.expenses, settings.currency)}
                        </td>
                        <td
                          className={`py-2.5 px-4 text-right font-mono tabular-nums font-medium ${
                            row.net >= 0 ? 'text-[#33292e]' : 'text-[#a84a3e]'
                          }`}
                        >
                          {row.net >= 0 ? '+' : ''}
                          {formatCurrency(row.net, settings.currency)}
                        </td>
                        <td className="py-2.5 pl-4 text-right font-mono tabular-nums text-[#6c5e65]">
                          {margin.toFixed(1)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="text-sm text-[#7e6f77] py-8 text-center">
            No monthly history yet. Add transactions to generate comparisons.
          </p>
        )}
      </section>

      {/* Settings & Data Management */}
      <section className="no-print grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#fffdfb] border border-[#eae0dc] rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-[#33292e]">Bakery profile</h2>
            <p className="text-xs text-[#7e6f77] mt-0.5">
              Customize your shop name and display currency. Changes save automatically in this browser.
            </p>
          </div>

          <div className="space-y-3.5">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#594c53]">Bakery name</span>
              <input
                type="text"
                value={settings.bakeryName}
                onChange={(e) => onUpdateSettings({ ...settings, bakeryName: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-[#e3d4da] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#c07a8a]/30"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#594c53]">Owner / manager name</span>
              <input
                type="text"
                value={settings.ownerName}
                onChange={(e) => onUpdateSettings({ ...settings, ownerName: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-[#e3d4da] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#c07a8a]/30"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#594c53]">Currency</span>
              <select
                value={settings.currency}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, currency: e.target.value as CurrencyCode })
                }
                className="w-full px-3 py-2 text-sm bg-white border border-[#e3d4da] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#c07a8a]/30"
              >
                {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
                  <option key={code} value={code}>
                    {CURRENCIES[code].label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="bg-[#fffdfb] border border-[#eae0dc] rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-[#33292e]">Data & backups</h2>
            <p className="text-xs text-[#7e6f77] mt-0.5">
              Entries are stored locally in your browser. Export a CSV spreadsheet or JSON backup anytime.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => exportTransactionsToCsv(transactions, 'crumbledger-full-ledger.csv')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#473a40] bg-[#f4eaee] hover:bg-[#ecdee4] rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>

            <button
              type="button"
              onClick={() =>
                exportJsonBackup(
                  { exportedAt: new Date().toISOString(), settings, transactions },
                  'crumbledger-backup.json'
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#473a40] bg-[#f4eaee] hover:bg-[#ecdee4] rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON backup
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#473a40] bg-[#f4eaee] hover:bg-[#ecdee4] rounded-lg transition-colors whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              Import JSON backup
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>

          {importError && (
            <p className="text-xs text-[#a84a3e] bg-[#fdece7] border border-[#f5ccc0] rounded-lg px-3 py-2">
              {importError}
            </p>
          )}

          <div className="pt-4 border-t border-[#efe6e2] flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onRequestResetSample}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#594c53] bg-white border border-[#e3d4da] hover:bg-[#f9eff3] rounded-lg transition-colors whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restore sample bakery data
            </button>

            <button
              type="button"
              onClick={onRequestClearAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#a84a3e] bg-white border border-[#f2cbc4] hover:bg-[#fdece7] rounded-lg transition-colors whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear all entries
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

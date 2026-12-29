import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Croissant, Plus, TrendingDown, TrendingUp } from 'lucide-react';
import {
  BakerySettings,
  CATEGORY_COLORS,
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  INCOME_CATEGORIES,
  INCOME_CHANNEL_COLORS,
  IncomeCategory,
  Timeframe,
  Transaction,
  ViewRoute,
} from '../types/bakery';
import {
  computeSummary,
  filterByDateRange,
  formatCurrency,
  formatDayMonth,
  formatMonthLabel,
  formatShortDate,
  formatWholeCurrency,
  getReferenceDate,
  getTimeframeRange,
  percentDelta,
} from '../utils/format';

const BANNER_URL = '/src/assets/images/bakery_counter_banner_1798525212888.jpg';

interface OverviewViewProps {
  transactions: Transaction[];
  settings: BakerySettings;
  timeframe: Timeframe;
  onChangeTimeframe: (tf: Timeframe) => void;
  onNavigate: (view: ViewRoute) => void;
  onOpenNewEntry: (presetType?: 'income' | 'expense') => void;
  onEditEntry: (tx: Transaction) => void;
}

const TIMEFRAME_OPTIONS: Array<{ id: Timeframe; label: string }> = [
  { id: 'this-month', label: 'This Month' },
  { id: 'last-month', label: 'Last Month' },
  { id: 'this-quarter', label: 'Quarter' },
  { id: 'this-year', label: 'This Year' },
  { id: 'all-time', label: 'All Time' },
];

export function OverviewView({
  transactions,
  settings,
  timeframe,
  onChangeTimeframe,
  onNavigate,
  onOpenNewEntry,
  onEditEntry,
}: OverviewViewProps) {
  const [bannerFailed, setBannerFailed] = useState(false);

  const referenceDate = useMemo(() => getReferenceDate(transactions), [transactions]);
  const range = useMemo(
    () => getTimeframeRange(timeframe, referenceDate),
    [timeframe, referenceDate]
  );

  const currentTx = useMemo(
    () => filterByDateRange(transactions, range.start, range.end),
    [transactions, range.start, range.end]
  );

  const previousTx = useMemo(() => {
    if (!range.prevStart || !range.prevEnd) return [];
    return filterByDateRange(transactions, range.prevStart, range.prevEnd);
  }, [transactions, range.prevStart, range.prevEnd]);

  const summary = useMemo(() => computeSummary(currentTx), [currentTx]);
  const prevSummary = useMemo(() => computeSummary(previousTx), [previousTx]);

  const incomeDelta = range.prevStart ? percentDelta(summary.income, prevSummary.income) : null;
  const expenseDelta = range.prevStart ? percentDelta(summary.expenses, prevSummary.expenses) : null;
  const netDelta = range.prevStart ? percentDelta(summary.net, prevSummary.net) : null;

  const chartData = useMemo(() => {
    const groupByMonth =
      timeframe === 'this-quarter' || timeframe === 'this-year' || timeframe === 'all-time';
    const buckets = new Map<string, { key: string; label: string; income: number; expenses: number }>();

    for (const tx of currentTx) {
      const key = groupByMonth ? tx.date.slice(0, 7) : tx.date;
      const existing = buckets.get(key) || {
        key,
        label: groupByMonth ? formatMonthLabel(key) : formatDayMonth(key),
        income: 0,
        expenses: 0,
      };
      if (tx.type === 'income') {
        existing.income += tx.amount;
      } else {
        existing.expenses += tx.amount;
      }
      buckets.set(key, existing);
    }

    return Array.from(buckets.values()).sort((a, b) => a.key.localeCompare(b.key));
  }, [currentTx, timeframe]);

  const expenseBreakdown = useMemo(() => {
    const totals = new Map<ExpenseCategory, number>();
    for (const cat of EXPENSE_CATEGORIES) totals.set(cat, 0);
    for (const tx of currentTx) {
      if (tx.type === 'expense') {
        const cat = tx.category as ExpenseCategory;
        totals.set(cat, (totals.get(cat) || 0) + tx.amount);
      }
    }
    return Array.from(totals.entries())
      .map(([name, value]) => ({
        name,
        value,
        percent: summary.expenses > 0 ? (value / summary.expenses) * 100 : 0,
        color: CATEGORY_COLORS[name] || '#b9a5d8',
      }))
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [currentTx, summary.expenses]);

  const incomeBreakdown = useMemo(() => {
    const totals = new Map<IncomeCategory, number>();
    for (const cat of INCOME_CATEGORIES) totals.set(cat, 0);
    for (const tx of currentTx) {
      if (tx.type === 'income') {
        const cat = tx.category as IncomeCategory;
        totals.set(cat, (totals.get(cat) || 0) + tx.amount);
      }
    }
    return Array.from(totals.entries())
      .map(([name, value]) => ({
        name,
        value,
        percent: summary.income > 0 ? (value / summary.income) * 100 : 0,
        color: INCOME_CHANNEL_COLORS[name] || '#7ec4a7',
      }))
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [currentTx, summary.income]);

  const recentTransactions = useMemo(
    () =>
      [...currentTx]
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
        .slice(0, 7),
    [currentTx]
  );

  const formatDelta = (delta: number | null, invertGood = false) => {
    if (delta === null || !Number.isFinite(delta)) return null;
    const isPositive = delta >= 0;
    const isGood = invertGood ? !isPositive : isPositive;
    return (
      <span
        className={`inline-flex items-center gap-1 text-xs font-medium tabular-nums ${
          isGood ? 'text-[#2f6f55]' : 'text-[#a84a3e]'
        }`}
      >
        {isPositive ? (
          <TrendingUp className="h-3.5 w-3.5 shrink-0" />
        ) : (
          <TrendingDown className="h-3.5 w-3.5 shrink-0" />
        )}
        {isPositive ? '+' : ''}
        {delta.toFixed(1)}% vs prior
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Editorial Bakery Header Strip */}
      <section className="grid grid-cols-1 lg:grid-cols-12 bg-[#fffdfb] border border-[#eae0dc] rounded-xl overflow-hidden items-stretch">
        <div className="lg:col-span-7 p-6 lg:p-7 flex flex-col justify-between gap-5">
          <div>
            <p className="text-xs font-medium text-[#8a6d79]">
              {settings.bakeryName} · {range.label}
            </p>
            <h1 className="mt-1.5 text-2xl lg:text-3xl font-bold tracking-tight text-[#33292e] text-balance">
              Income and expense summary
            </h1>
            <p className="mt-2 text-sm text-[#6c5e65] max-w-xl leading-relaxed">
              {summary.totalCount > 0
                ? `${summary.incomeCount} income and ${summary.expenseCount} expense entries recorded for this period. Net operating profit stands at ${formatCurrency(summary.net, settings.currency)}.`
                : 'No entries logged in this period yet. Record your first daily register close or ingredient purchase to see cashflow trends.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Select reporting timeframe"
              className="flex flex-wrap items-center gap-1 p-1 bg-[#f4eaee] rounded-lg"
            >
              {TIMEFRAME_OPTIONS.map((opt) => {
                const active = timeframe === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeTimeframe(opt.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c07a8a]/40 ${
                      active
                        ? 'bg-white text-[#3a2831] shadow-xs'
                        : 'text-[#6c5e65] hover:text-[#33292e]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[180px] lg:min-h-full bg-[#f3e5e9] overflow-hidden">
          {!bannerFailed ? (
            <img
              src={BANNER_URL}
              alt="Sunlit artisan bakery counter with sourdough loaves and croissants"
              referrerPolicy="no-referrer"
              onError={() => setBannerFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#f8e6ec] to-[#f4ece3] text-[#7c5c66] p-6">
              <Croissant className="h-8 w-8 text-[#a45d6d]/80" />
              <span className="text-xs font-medium">{settings.bakeryName}</span>
            </div>
          )}
        </div>
      </section>

      {/* 4-Column Soft Pastel KPI Strip */}
      <section
        aria-label="Key financial metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 border border-[#eae0dc] rounded-xl overflow-hidden divide-y sm:divide-y-0 sm:divide-x divide-[#eae0dc]"
      >
        <div className="p-5 lg:p-6 bg-[#f2faf6]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#4a6f5e]">Total Income</span>
            <span className="text-xs text-[#6a8e7c] font-mono tabular-nums">
              {summary.incomeCount} entries
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl lg:text-[26px] font-semibold tracking-tight text-[#255742] tabular-nums">
            {formatCurrency(summary.income, settings.currency)}
          </p>
          <div className="mt-2 min-h-[18px]">
            {formatDelta(incomeDelta) || (
              <span className="text-xs text-[#5d8070]">Sales & orders combined</span>
            )}
          </div>
        </div>

        <div className="p-5 lg:p-6 bg-[#fef4f0]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#8a5248]">Total Expenses</span>
            <span className="text-xs text-[#a67268] font-mono tabular-nums">
              {summary.expenseCount} entries
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl lg:text-[26px] font-semibold tracking-tight text-[#8d3e34] tabular-nums">
            {formatCurrency(summary.expenses, settings.currency)}
          </p>
          <div className="mt-2 min-h-[18px]">
            {formatDelta(expenseDelta, true) || (
              <span className="text-xs text-[#9c6a61]">Ingredients, payroll & overhead</span>
            )}
          </div>
        </div>

        <div className="p-5 lg:p-6 bg-[#f5f2fb] sm:border-t xl:border-t-0 border-[#eae0dc]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#645582]">Net Profit</span>
            <span
              className={`text-xs font-medium ${
                summary.net >= 0 ? 'text-[#2f6f55]' : 'text-[#a84a3e]'
              }`}
            >
              {summary.net >= 0 ? 'Surplus' : 'Deficit'}
            </span>
          </div>
          <p
            className={`mt-2 font-mono text-2xl lg:text-[26px] font-semibold tracking-tight tabular-nums ${
              summary.net >= 0 ? 'text-[#3c3059]' : 'text-[#a84a3e]'
            }`}
          >
            {summary.net >= 0 ? '+' : ''}
            {formatCurrency(summary.net, settings.currency)}
          </p>
          <div className="mt-2 min-h-[18px]">
            {formatDelta(netDelta) || (
              <span className="text-xs text-[#7a6b96]">Income minus expenses</span>
            )}
          </div>
        </div>

        <div className="p-5 lg:p-6 bg-[#fdf3f6] sm:border-t xl:border-t-0 border-[#eae0dc]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#8a5566]">Profit Margin</span>
            <span className="text-xs text-[#a67686]">Operating</span>
          </div>
          <p className="mt-2 font-mono text-2xl lg:text-[26px] font-semibold tracking-tight text-[#663646] tabular-nums">
            {summary.income > 0 ? `${summary.margin.toFixed(1)}%` : '0.0%'}
          </p>
          <div className="mt-2 min-h-[18px]">
            <span className="text-xs text-[#916372]">
              {summary.income > 0
                ? `${((summary.expenses / summary.income) * 100).toFixed(1)}% expense ratio`
                : 'No revenue logged'}
            </span>
          </div>
        </div>
      </section>

      {/* Main Charts Row */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Income vs Expenses Bar Chart */}
        <div className="xl:col-span-8 bg-[#fffdfb] border border-[#eae0dc] rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-lg font-semibold text-[#33292e]">Income vs expenses</h2>
              <p className="text-xs text-[#7e6f77] mt-0.5">
                {timeframe === 'this-month' || timeframe === 'last-month'
                  ? 'Daily totals across recorded dates'
                  : 'Monthly totals across the selected period'}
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

          {chartData.length > 0 ? (
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={4}>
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
                      const inc = Number(payload.find((p) => p.dataKey === 'income')?.value || 0);
                      const exp = Number(payload.find((p) => p.dataKey === 'expenses')?.value || 0);
                      const net = inc - exp;
                      return (
                        <div className="bg-[#3a2d33] text-[#fcf7f8] rounded-lg px-3.5 py-2.5 shadow-lg text-xs space-y-1">
                          <p className="font-semibold text-[#f3e6eb] pb-1 border-b border-[#524049]">
                            {label}
                          </p>
                          <div className="flex items-center justify-between gap-6">
                            <span className="text-[#dbcad1]">Income</span>
                            <span className="font-mono tabular-nums text-[#a6e3c9]">
                              {formatCurrency(inc, settings.currency)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-6">
                            <span className="text-[#dbcad1]">Expenses</span>
                            <span className="font-mono tabular-nums text-[#f9c5b4]">
                              {formatCurrency(exp, settings.currency)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-6 pt-1 border-t border-[#524049]">
                            <span className="text-[#fcf7f8] font-medium">Net</span>
                            <span
                              className={`font-mono tabular-nums font-medium ${
                                net >= 0 ? 'text-[#c2eedb]' : 'text-[#fab3b3]'
                              }`}
                            >
                              {net >= 0 ? '+' : ''}
                              {formatCurrency(net, settings.currency)}
                            </span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="income" name="Income" fill="#7ec4a7" radius={[5, 5, 0, 0]} maxBarSize={36} />
                  <Bar dataKey="expenses" name="Expenses" fill="#f2a68d" radius={[5, 5, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[300px] flex flex-col items-center justify-center text-center gap-3">
              <p className="text-sm text-[#7e6f77]">No cashflow entries in {range.label}.</p>
              <button
                type="button"
                onClick={() => onOpenNewEntry('income')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#a45d6d] text-white rounded-lg hover:bg-[#914e5d] transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                Log first entry
              </button>
            </div>
          )}
        </div>

        {/* Expense Breakdown Donut */}
        <div className="xl:col-span-4 bg-[#fffdfb] border border-[#eae0dc] rounded-xl p-6 flex flex-col">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h2 className="text-lg font-semibold text-[#33292e]">Expense mix</h2>
            <button
              type="button"
              onClick={() => onNavigate('expenses')}
              className="text-xs font-medium text-[#9e5869] hover:text-[#7e4150] whitespace-nowrap"
            >
              Details
            </button>
          </div>

          {expenseBreakdown.length > 0 ? (
            <>
              <div className="h-[185px] w-full shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={expenseBreakdown}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={80}
                      paddingAngle={2.5}
                      stroke="none"
                    >
                      {expenseBreakdown.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const item = payload[0].payload as (typeof expenseBreakdown)[number];
                        return (
                          <div className="bg-[#3a2d33] text-[#fcf7f8] rounded-md px-3 py-2 text-xs shadow-lg">
                            <p className="font-medium">{item.name}</p>
                            <p className="font-mono tabular-nums text-[#e8d7de] mt-0.5">
                              {formatCurrency(item.value, settings.currency)} ({item.percent.toFixed(1)}%)
                            </p>
                          </div>
                        );
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <ul className="mt-4 divide-y divide-[#f3ebee] flex-1 overflow-y-auto">
                {expenseBreakdown.slice(0, 6).map((item) => (
                  <li key={item.name} className="py-2 flex items-center justify-between gap-3 text-xs">
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span className="text-[#594c53] truncate">{item.name}</span>
                    </span>
                    <span className="font-mono tabular-nums text-[#33292e] whitespace-nowrap shrink-0">
                      {formatWholeCurrency(item.value, settings.currency)}
                      <span className="text-[#998991] ml-1.5">{item.percent.toFixed(0)}%</span>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 py-8">
              <p className="text-sm text-[#7e6f77]">No expenses logged in this period.</p>
              <button
                type="button"
                onClick={() => onOpenNewEntry('expense')}
                className="text-xs font-medium text-[#9e5869] hover:underline"
              >
                Add an expense
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Income Channels & Recent Entries */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Income Channels */}
        <div className="xl:col-span-4 bg-[#fffdfb] border border-[#eae0dc] rounded-xl p-6">
          <div className="flex items-baseline justify-between gap-2 mb-5">
            <h2 className="text-lg font-semibold text-[#33292e]">Income channels</h2>
            <button
              type="button"
              onClick={() => onNavigate('income')}
              className="text-xs font-medium text-[#9e5869] hover:text-[#7e4150] whitespace-nowrap"
            >
              View all
            </button>
          </div>

          {incomeBreakdown.length > 0 ? (
            <div className="space-y-4">
              {incomeBreakdown.map((item) => (
                <div key={item.name} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-medium text-[#473a40] truncate">{item.name}</span>
                    <span className="font-mono tabular-nums text-[#6c5e65] shrink-0">
                      {formatWholeCurrency(item.value, settings.currency)} · {item.percent.toFixed(0)}%
                    </span>
                  </div>
                  <div className="h-2 w-full bg-[#f4eaee] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(item.percent, 2)}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#7e6f77] py-8 text-center">No income entries in this period.</p>
          )}
        </div>

        {/* Recent Entries Table */}
        <div className="xl:col-span-8 bg-[#fffdfb] border border-[#eae0dc] rounded-xl overflow-hidden flex flex-col">
          <div className="px-6 py-5 flex items-center justify-between gap-4 border-b border-[#efe6e2]">
            <div>
              <h2 className="text-lg font-semibold text-[#33292e]">Recent entries</h2>
              <p className="text-xs text-[#7e6f77] mt-0.5">
                Click any row to edit details or adjust amounts
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('ledger')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6c5e65] hover:text-[#33292e] whitespace-nowrap shrink-0"
            >
              Open ledger
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {recentTransactions.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#efe6e2] bg-[#f8f1f4] text-xs font-medium text-[#7e6f77]">
                    <th className="py-2.5 pl-6 pr-3 whitespace-nowrap">Date</th>
                    <th className="py-2.5 px-3">Entry</th>
                    <th className="py-2.5 px-3 hidden sm:table-cell whitespace-nowrap">Category</th>
                    <th className="py-2.5 px-3 hidden md:table-cell whitespace-nowrap">Method</th>
                    <th className="py-2.5 pl-3 pr-6 text-right whitespace-nowrap">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f3ebee] text-sm">
                  {recentTransactions.map((tx) => {
                    const isIncome = tx.type === 'income';
                    return (
                      <tr
                        key={tx.id}
                        onClick={() => onEditEntry(tx)}
                        className="hover:bg-[#fcf5f7] cursor-pointer transition-colors"
                      >
                        <td className="py-3 pl-6 pr-3 font-mono text-xs text-[#7e6f77] whitespace-nowrap tabular-nums">
                          {formatShortDate(tx.date)}
                        </td>
                        <td className="py-3 px-3 min-w-[180px]">
                          <p className="font-medium text-[#33292e] truncate max-w-[260px]">
                            {tx.description}
                          </p>
                          <p className="text-xs text-[#7e6f77] truncate max-w-[260px]">
                            {isIncome ? 'Income' : 'Expense'}
                            {tx.counterparty ? ` · ${tx.counterparty}` : ''}
                          </p>
                        </td>
                        <td className="py-3 px-3 hidden sm:table-cell text-xs text-[#64565d] whitespace-nowrap">
                          {tx.category}
                        </td>
                        <td className="py-3 px-3 hidden md:table-cell text-xs text-[#87777f] whitespace-nowrap">
                          {tx.paymentMethod}
                        </td>
                        <td
                          className={`py-3 pl-3 pr-6 text-right font-mono text-sm font-medium whitespace-nowrap tabular-nums ${
                            isIncome ? 'text-[#2f6f55]' : 'text-[#a84a3e]'
                          }`}
                        >
                          {isIncome ? '+' : '-'}
                          {formatCurrency(tx.amount, settings.currency)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-[#7e6f77]">No entries recorded for {range.label}.</p>
              <button
                type="button"
                onClick={() => onOpenNewEntry()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#a45d6d] text-white rounded-lg hover:bg-[#914e5d] transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                Add entry
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

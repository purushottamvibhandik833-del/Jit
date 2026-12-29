import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Copy,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  BakerySettings,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  Transaction,
  TransactionType,
} from '../types/bakery';
import {
  computeSummary,
  exportTransactionsToCsv,
  formatCurrency,
  formatFullMonthLabel,
  formatShortDate,
} from '../utils/format';

interface LedgerViewProps {
  mode: 'all' | TransactionType;
  transactions: Transaction[];
  settings: BakerySettings;
  onAddEntry: (presetType?: TransactionType) => void;
  onEditEntry: (tx: Transaction) => void;
  onDuplicateEntry: (tx: Transaction) => void;
  onDeleteEntry: (tx: Transaction) => void;
}

type SortField = 'date' | 'description' | 'category' | 'amount';
type SortDir = 'asc' | 'desc';

export function LedgerView({
  mode,
  transactions,
  settings,
  onAddEntry,
  onEditEntry,
  onDuplicateEntry,
  onDeleteEntry,
}: LedgerViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>(mode);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState('all');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  React.useEffect(() => {
    setTypeFilter(mode);
    setCategoryFilter('all');
  }, [mode]);

  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    for (const tx of transactions) {
      months.add(tx.date.slice(0, 7));
    }
    return Array.from(months).sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  const categoryOptions = useMemo(() => {
    if (typeFilter === 'income') return [...INCOME_CATEGORIES];
    if (typeFilter === 'expense') return [...EXPENSE_CATEGORIES];
    return [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];
  }, [typeFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions
      .filter((tx) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
        if (paymentFilter !== 'all' && tx.paymentMethod !== paymentFilter) return false;
        if (monthFilter !== 'all' && !tx.date.startsWith(monthFilter)) return false;
        if (q) {
          const hay = [
            tx.description,
            tx.counterparty,
            tx.category,
            tx.reference,
            tx.notes,
            tx.paymentMethod,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortField === 'date') {
          cmp = a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);
        } else if (sortField === 'description') {
          cmp = a.description.localeCompare(b.description);
        } else if (sortField === 'category') {
          cmp = a.category.localeCompare(b.category);
        } else if (sortField === 'amount') {
          const aVal = a.type === 'income' ? a.amount : -a.amount;
          const bVal = b.type === 'income' ? b.amount : -b.amount;
          cmp = aVal - bVal;
        }
        return sortDir === 'asc' ? cmp : -cmp;
      });
  }, [transactions, typeFilter, categoryFilter, paymentFilter, monthFilter, search, sortField, sortDir]);

  const totals = useMemo(() => computeSummary(filtered), [filtered]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'description' || field === 'category' ? 'asc' : 'desc');
    }
  };

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-3.5 w-3.5 text-[#cbb9c1]" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3.5 w-3.5 text-[#5c4c54]" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-[#5c4c54]" />
    );
  };

  const hasFilters =
    search.trim() !== '' ||
    categoryFilter !== 'all' ||
    paymentFilter !== 'all' ||
    monthFilter !== 'all' ||
    (mode === 'all' && typeFilter !== 'all');

  const clearFilters = () => {
    setSearch('');
    setCategoryFilter('all');
    setPaymentFilter('all');
    setMonthFilter('all');
    setTypeFilter(mode);
  };

  const pageHeading =
    mode === 'income'
      ? 'Bakery income'
      : mode === 'expense'
      ? 'Bakery expenses'
      : 'Full ledger';

  const pageSubtitle =
    mode === 'income'
      ? 'Daily counter receipts, custom cake orders, wholesale invoices, and catering.'
      : mode === 'expense'
      ? 'Ingredients, payroll, packaging, utilities, storefront lease, and repairs.'
      : 'Search, filter, sort, and edit every recorded income and expense entry.';

  return (
    <div className="space-y-6">
      {/* Header & CSV Export */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#33292e]">{pageHeading}</h1>
          <p className="text-sm text-[#6c5e65] mt-1">{pageSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={() =>
            exportTransactionsToCsv(
              filtered,
              `crumbledger-${mode}-${monthFilter === 'all' ? 'all' : monthFilter}.csv`
            )
          }
          disabled={filtered.length === 0}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-[#4d3f46] bg-[#fffdfb] border border-[#e3d4da] rounded-lg hover:bg-[#f9eff3] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          Export filtered CSV
        </button>
      </div>

      {/* Filtered Totals Bar */}
      <section
        aria-label="Filtered totals"
        className="grid grid-cols-1 sm:grid-cols-3 border border-[#eae0dc] rounded-xl overflow-hidden divide-y sm:divide-y-0 sm:divide-x divide-[#eae0dc]"
      >
        <div className="px-5 py-4 bg-[#f2faf6] flex items-center justify-between sm:block">
          <p className="text-xs font-medium text-[#4a6f5e]">
            {mode === 'expense' ? 'Entries matched' : 'Income matched'}
          </p>
          <p className="sm:mt-1 font-mono text-lg font-semibold tabular-nums text-[#255742]">
            {mode === 'expense'
              ? `${totals.totalCount}`
              : `+${formatCurrency(totals.income, settings.currency)}`}
          </p>
        </div>

        <div className="px-5 py-4 bg-[#fef4f0] flex items-center justify-between sm:block">
          <p className="text-xs font-medium text-[#8a5248]">
            {mode === 'income' ? 'Entries matched' : 'Expenses matched'}
          </p>
          <p className="sm:mt-1 font-mono text-lg font-semibold tabular-nums text-[#8d3e34]">
            {mode === 'income'
              ? `${totals.totalCount}`
              : `-${formatCurrency(totals.expenses, settings.currency)}`}
          </p>
        </div>

        <div className="px-5 py-4 bg-[#f5f2fb] flex items-center justify-between sm:block">
          <p className="text-xs font-medium text-[#645582]">
            {mode === 'all' ? 'Net balance' : 'Average entry'}
          </p>
          <p
            className={`sm:mt-1 font-mono text-lg font-semibold tabular-nums ${
              mode === 'all'
                ? totals.net >= 0
                  ? 'text-[#3c3059]'
                  : 'text-[#a84a3e]'
                : 'text-[#3c3059]'
            }`}
          >
            {mode === 'all'
              ? `${totals.net >= 0 ? '+' : ''}${formatCurrency(totals.net, settings.currency)}`
              : totals.totalCount > 0
              ? formatCurrency(
                  (mode === 'income' ? totals.income : totals.expenses) / totals.totalCount,
                  settings.currency
                )
              : formatCurrency(0, settings.currency)}
          </p>
        </div>
      </section>

      {/* Filter Bar & Table */}
      <section className="bg-[#fffdfb] border border-[#eae0dc] rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#efe6e2] flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-4 w-4 text-[#a39199] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search description, supplier, customer, or receipt #..."
              aria-label="Search transactions"
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#faf4f6] border border-[#eadde2] rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#c07a8a]/30 focus:border-[#c07a8a]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {mode === 'all' && (
              <div className="flex items-center gap-0.5 p-1 bg-[#f4eaee] rounded-lg">
                {(['all', 'income', 'expense'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setTypeFilter(t);
                      setCategoryFilter('all');
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      typeFilter === t
                        ? 'bg-white text-[#3a2831] shadow-xs'
                        : 'text-[#6c5e65] hover:text-[#33292e]'
                    }`}
                  >
                    {t === 'all' ? 'All' : t === 'income' ? 'Income' : 'Expenses'}
                  </button>
                ))}
              </div>
            )}

            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              aria-label="Filter by month"
              className="px-3 py-2 text-xs font-medium text-[#4d3f46] bg-white border border-[#e6d8de] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#c07a8a]/30"
            >
              <option value="all">All months</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {formatFullMonthLabel(m)}
                </option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="px-3 py-2 text-xs font-medium text-[#4d3f46] bg-white border border-[#e6d8de] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#c07a8a]/30 max-w-[180px]"
            >
              <option value="all">All categories</option>
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              aria-label="Filter by payment method"
              className="px-3 py-2 text-xs font-medium text-[#4d3f46] bg-white border border-[#e6d8de] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#c07a8a]/30"
            >
              <option value="all">All methods</option>
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>
                  {pm}
                </option>
              ))}
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="px-2.5 py-2 text-xs font-medium text-[#9e5869] hover:underline whitespace-nowrap"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        {/* Data Table */}
        {filtered.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#efe6e2] bg-[#f8f1f4] text-xs font-medium text-[#7e6f77]">
                  <th className="py-2.5 pl-5 pr-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('date')}
                      className="inline-flex items-center gap-1 hover:text-[#33292e]"
                    >
                      Date
                      {renderSortIcon('date')}
                    </button>
                  </th>
                  <th className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => handleSort('description')}
                      className="inline-flex items-center gap-1 hover:text-[#33292e]"
                    >
                      Description
                      {renderSortIcon('description')}
                    </button>
                  </th>
                  <th className="py-2.5 px-3 whitespace-nowrap hidden md:table-cell">
                    <button
                      type="button"
                      onClick={() => handleSort('category')}
                      className="inline-flex items-center gap-1 hover:text-[#33292e]"
                    >
                      Category
                      {renderSortIcon('category')}
                    </button>
                  </th>
                  <th className="py-2.5 px-3 whitespace-nowrap hidden lg:table-cell">Method</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('amount')}
                      className="inline-flex items-center gap-1 hover:text-[#33292e]"
                    >
                      Amount
                      {renderSortIcon('amount')}
                    </button>
                  </th>
                  <th className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f3ebee] text-sm">
                {filtered.map((tx) => {
                  const isIncome = tx.type === 'income';
                  return (
                    <tr key={tx.id} className="hover:bg-[#fcf5f7] transition-colors group">
                      <td className="py-3 pl-5 pr-3 font-mono text-xs text-[#7e6f77] whitespace-nowrap tabular-nums">
                        {formatShortDate(tx.date)}
                      </td>
                      <td className="py-3 px-3 min-w-[200px]">
                        <p className="font-medium text-[#33292e]">{tx.description}</p>
                        <p className="text-xs text-[#7e6f77] mt-0.5">
                          {isIncome ? 'Income' : 'Expense'}
                          {tx.counterparty ? ` · ${tx.counterparty}` : ''}
                          {tx.reference ? ` · #${tx.reference}` : ''}
                        </p>
                      </td>
                      <td className="py-3 px-3 text-xs text-[#594c53] whitespace-nowrap hidden md:table-cell">
                        {tx.category}
                      </td>
                      <td className="py-3 px-3 text-xs text-[#87777f] whitespace-nowrap hidden lg:table-cell">
                        {tx.paymentMethod}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-mono text-sm font-medium whitespace-nowrap tabular-nums ${
                          isIncome ? 'text-[#2f6f55]' : 'text-[#a84a3e]'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {formatCurrency(tx.amount, settings.currency)}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onEditEntry(tx)}
                            title="Edit entry"
                            aria-label={`Edit ${tx.description}`}
                            className="p-1.5 text-[#9c8c94] hover:text-[#33292e] hover:bg-[#f4eaee] rounded-md transition-colors"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateEntry(tx)}
                            title="Duplicate entry"
                            aria-label={`Duplicate ${tx.description}`}
                            className="p-1.5 text-[#9c8c94] hover:text-[#33292e] hover:bg-[#f4eaee] rounded-md transition-colors"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEntry(tx)}
                            title="Delete entry"
                            aria-label={`Delete ${tx.description}`}
                            className="p-1.5 text-[#9c8c94] hover:text-[#a84a3e] hover:bg-[#fdece7] rounded-md transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-16 px-6 text-center space-y-3">
            <p className="text-sm font-medium text-[#33292e]">
              {hasFilters ? 'No entries match your filters' : 'No entries recorded yet'}
            </p>
            <p className="text-xs text-[#7e6f77] max-w-sm mx-auto">
              {hasFilters
                ? 'Try clearing the search query or selecting a wider month range.'
                : 'Start tracking your bakery by logging a daily register close or supply invoice.'}
            </p>
            <div className="pt-2 flex items-center justify-center gap-2.5">
              {hasFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-4 py-2 text-xs font-medium text-[#5c4e55] bg-[#f4eaee] hover:bg-[#ecdee4] rounded-lg transition-colors"
                >
                  Reset filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    onAddEntry(mode === 'income' || mode === 'expense' ? mode : 'income')
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#a45d6d] hover:bg-[#914e5d] rounded-lg transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add first entry
                </button>
              )}
            </div>
          </div>
        )}

        {/* Table Footer */}
        {filtered.length > 0 && (
          <div className="px-5 py-3 border-t border-[#efe6e2] bg-[#f9f3f5] flex items-center justify-between text-xs text-[#7e6f77]">
            <span className="font-mono tabular-nums">
              Showing {filtered.length} of {transactions.length} entries
            </span>
            <span className="hidden sm:inline">
              Use the duplicate button for recurring deliveries or payroll
            </span>
          </div>
        )}
      </section>
    </div>
  );
}

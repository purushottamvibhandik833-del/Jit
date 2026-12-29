import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  CURRENCIES,
  CurrencyCode,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  PaymentMethod,
  QUICK_TEMPLATES,
  QuickTemplate,
  Transaction,
  TransactionCategory,
  TransactionType,
} from '../types/bakery';
import { getTodayISO } from '../utils/format';

interface TransactionModalProps {
  open: boolean;
  editingTransaction: Transaction | null;
  defaultType: TransactionType;
  currency: CurrencyCode;
  onClose: () => void;
  onSave: (data: Omit<Transaction, 'id' | 'createdAt'>, existingId?: string) => void;
  onDelete?: (tx: Transaction) => void;
}

export function TransactionModal({
  open,
  editingTransaction,
  defaultType,
  currency,
  onClose,
  onSave,
  onDelete,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>(defaultType);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TransactionCategory>(INCOME_CATEGORIES[0]);
  const [counterparty, setCounterparty] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Card');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmount(editingTransaction.amount.toFixed(2));
      setDate(editingTransaction.date);
      setDescription(editingTransaction.description);
      setCategory(editingTransaction.category);
      setCounterparty(editingTransaction.counterparty);
      setPaymentMethod(editingTransaction.paymentMethod);
      setReference(editingTransaction.reference);
      setNotes(editingTransaction.notes);
    } else {
      setType(defaultType);
      setAmount('');
      setDate(getTodayISO());
      setDescription('');
      setCategory(
        defaultType === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]
      );
      setCounterparty('');
      setPaymentMethod('Card');
      setReference('');
      setNotes('');
    }
  }, [open, editingTransaction, defaultType]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const currencySymbol = CURRENCIES[currency].symbol;

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const nextCats = nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!(nextCats as readonly string[]).includes(category)) {
      setCategory(nextCats[0]);
    }
  };

  const applyTemplate = (tpl: QuickTemplate) => {
    setType(tpl.type);
    setCategory(tpl.category);
    setDescription(tpl.description);
    setPaymentMethod(tpl.paymentMethod);
    setCounterparty(tpl.counterparty);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Please enter a valid positive amount.');
      return;
    }
    if (!description.trim()) {
      setError('Please add a short description for this entry.');
      return;
    }
    if (!date) {
      setError('Please choose a transaction date.');
      return;
    }

    onSave(
      {
        type,
        date,
        description: description.trim(),
        category,
        amount: Math.round(numericAmount * 100) / 100,
        counterparty: counterparty.trim(),
        paymentMethod,
        reference: reference.trim(),
        notes: notes.trim(),
      },
      editingTransaction?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div
        className="fixed inset-0 bg-[#33292e]/30"
        aria-hidden="true"
        onClick={onClose}
      />

      <div className="relative w-full max-w-lg bg-[#fffdfb] h-full shadow-2xl border-l border-[#eae0dc] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#efe6e2] bg-[#faf3f5]">
          <div>
            <h2 id="tx-modal-title" className="text-lg font-semibold text-[#33292e]">
              {editingTransaction ? 'Edit entry' : 'Add entry'}
            </h2>
            <p className="text-xs text-[#7e6f77] mt-0.5">
              {editingTransaction
                ? 'Update transaction details below'
                : 'Log a bakery sale, order, or operating expense'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="p-2 -mr-2 text-[#7e6f77] hover:text-[#33292e] rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c07a8a]/40"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form id="tx-entry-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {!editingTransaction && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#7e6f77]">Quick fill</p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      tpl.type === 'income'
                        ? 'text-[#2f6f55] bg-[#ebf7f1] hover:bg-[#dcefe5]'
                        : 'text-[#9b4c42] bg-[#fceee9] hover:bg-[#f7dfd7]'
                    }`}
                  >
                    {tpl.type === 'income' ? '+ ' : '− '}
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Type Toggle */}
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#594c53]">Entry type</span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#f4eaee] rounded-lg">
              <button
                type="button"
                onClick={() => handleTypeChange('income')}
                className={`py-2 text-sm font-medium rounded-md transition-colors ${
                  type === 'income'
                    ? 'bg-[#e7f5ee] text-[#255742] shadow-xs'
                    : 'text-[#6c5e65] hover:text-[#33292e]'
                }`}
              >
                Income
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('expense')}
                className={`py-2 text-sm font-medium rounded-md transition-colors ${
                  type === 'expense'
                    ? 'bg-[#fdece7] text-[#8d3e34] shadow-xs'
                    : 'text-[#6c5e65] hover:text-[#33292e]'
                }`}
              >
                Expense
              </button>
            </div>
          </div>

          {/* Amount & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#594c53]">Amount ({currency})</span>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-[#9c8c94]">
                  {currencySymbol}
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full pl-8 pr-3 py-2.5 text-sm font-mono tabular-nums bg-white border border-[#e3d4da] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#c07a8a]/30 focus:border-[#c07a8a]"
                />
              </div>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#594c53]">Date</span>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono tabular-nums bg-white border border-[#e3d4da] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#c07a8a]/30 focus:border-[#c07a8a]"
              />
            </label>
          </div>

          {/* Description */}
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#594c53]">Description</span>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                type === 'income'
                  ? 'e.g. Saturday morning counter sales'
                  : 'e.g. 50kg organic bread flour'
              }
              className="w-full px-3 py-2.5 text-sm bg-white border border-[#e3d4da] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#c07a8a]/30 focus:border-[#c07a8a]"
            />
          </label>

          {/* Category & Payment Method */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#594c53]">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TransactionCategory)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#e3d4da] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#c07a8a]/30 focus:border-[#c07a8a]"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#594c53]">Payment method</span>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#e3d4da] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#c07a8a]/30 focus:border-[#c07a8a]"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Counterparty & Reference */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#594c53]">
                {type === 'income' ? 'Customer (optional)' : 'Supplier / vendor (optional)'}
              </span>
              <input
                type="text"
                value={counterparty}
                onChange={(e) => setCounterparty(e.target.value)}
                placeholder={type === 'income' ? 'Walk-in or client name' : 'Supplier name'}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#e3d4da] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#c07a8a]/30 focus:border-[#c07a8a]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#594c53]">
                Receipt / ref # (optional)
              </span>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="e.g. INV-9085"
                className="w-full px-3 py-2.5 text-sm font-mono bg-white border border-[#e3d4da] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#c07a8a]/30 focus:border-[#c07a8a]"
              />
            </label>
          </div>

          {/* Notes */}
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#594c53]">Notes (optional)</span>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any batch notes, quantities, or tax reminders..."
              className="w-full px-3 py-2.5 text-sm bg-white border border-[#e3d4da] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#c07a8a]/30 focus:border-[#c07a8a] resize-none"
            />
          </label>

          {error && (
            <p role="alert" className="text-xs font-medium text-[#a84a3e] bg-[#fdece7] border border-[#f5ccc0] rounded-lg px-3 py-2">
              {error}
            </p>
          )}
        </form>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-[#efe6e2] bg-[#faf3f5] flex items-center justify-between gap-3">
          {editingTransaction && onDelete ? (
            <button
              type="button"
              onClick={() => {
                onDelete(editingTransaction);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#a84a3e] hover:bg-[#fdece7] rounded-lg transition-colors whitespace-nowrap"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#5c4e55] bg-white border border-[#e3d4da] hover:bg-[#f4eaee] rounded-lg transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="tx-entry-form"
              className="px-4 py-2 text-sm font-medium text-white bg-[#a45d6d] hover:bg-[#914e5d] rounded-lg transition-colors whitespace-nowrap"
            >
              {editingTransaction ? 'Save changes' : 'Save entry'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

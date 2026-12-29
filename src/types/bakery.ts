export type TransactionType = 'income' | 'expense';

export type PaymentMethod = 'Card' | 'Cash' | 'Bank Transfer' | 'Delivery App';

export type Timeframe = 'this-month' | 'last-month' | 'this-quarter' | 'this-year' | 'all-time';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'INR';

export type ViewRoute = 'overview' | 'ledger' | 'income' | 'expenses' | 'reports';

export const INCOME_CATEGORIES = [
  'Counter Sales',
  'Custom Cakes',
  'Wholesale Orders',
  'Coffee & Beverages',
  'Catering & Events',
  'Delivery Orders',
] as const;

export const EXPENSE_CATEGORIES = [
  'Flour & Dry Goods',
  'Dairy & Eggs',
  'Packaging & Supplies',
  'Staff Payroll',
  'Utilities & Gas',
  'Rent & Lease',
  'Equipment & Maintenance',
  'Marketing & Fees',
] as const;

export type IncomeCategory = (typeof INCOME_CATEGORIES)[number];
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type TransactionCategory = IncomeCategory | ExpenseCategory;

export const PAYMENT_METHODS: readonly PaymentMethod[] = [
  'Card',
  'Cash',
  'Bank Transfer',
  'Delivery App',
] as const;

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  label: string;
  locale: string;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  USD: { code: 'USD', symbol: '$', label: 'US Dollar ($)', locale: 'en-US' },
  EUR: { code: 'EUR', symbol: '€', label: 'Euro (€)', locale: 'en-IE' },
  GBP: { code: 'GBP', symbol: '£', label: 'British Pound (£)', locale: 'en-GB' },
  INR: { code: 'INR', symbol: '₹', label: 'Indian Rupee (₹)', locale: 'en-IN' },
};

export interface Transaction {
  id: string;
  type: TransactionType;
  date: string; // YYYY-MM-DD
  description: string;
  category: TransactionCategory;
  amount: number; // Always positive number
  counterparty: string; // Customer or Supplier name
  paymentMethod: PaymentMethod;
  reference: string; // Receipt / Invoice number
  notes: string;
  createdAt: string; // ISO string
}

export interface BakerySettings {
  bakeryName: string;
  ownerName: string;
  currency: CurrencyCode;
  budgets: Record<ExpenseCategory, number>;
}

export interface QuickTemplate {
  label: string;
  type: TransactionType;
  category: TransactionCategory;
  description: string;
  paymentMethod: PaymentMethod;
  counterparty: string;
}

export const QUICK_TEMPLATES: QuickTemplate[] = [
  {
    label: 'Daily counter sales',
    type: 'income',
    category: 'Counter Sales',
    description: 'Morning & afternoon counter register close',
    paymentMethod: 'Card',
    counterparty: 'Walk-in customers',
  },
  {
    label: 'Custom cake order',
    type: 'income',
    category: 'Custom Cakes',
    description: 'Custom celebration cake balance',
    paymentMethod: 'Card',
    counterparty: '',
  },
  {
    label: 'Flour restock',
    type: 'expense',
    category: 'Flour & Dry Goods',
    description: 'Organic bread & pastry flour delivery',
    paymentMethod: 'Bank Transfer',
    counterparty: 'Millers Grain Co.',
  },
  {
    label: 'Dairy & butter',
    type: 'expense',
    category: 'Dairy & Eggs',
    description: 'Cultured butter, cream, and farm eggs',
    paymentMethod: 'Card',
    counterparty: 'Meadowbrook Dairy',
  },
  {
    label: 'Packaging order',
    type: 'expense',
    category: 'Packaging & Supplies',
    description: 'Kraft loaf bags, pastry boxes & parchment',
    paymentMethod: 'Card',
    counterparty: 'BakePack Supply',
  },
  {
    label: 'Staff payroll',
    type: 'expense',
    category: 'Staff Payroll',
    description: 'Bi-weekly baker & counter staff wages',
    paymentMethod: 'Bank Transfer',
    counterparty: 'Bakery Team',
  },
];

export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  'Staff Payroll': '#8e9ad8',
  'Rent & Lease': '#efa3b4',
  'Flour & Dry Goods': '#f2be86',
  'Dairy & Eggs': '#a6d4c2',
  'Utilities & Gas': '#b9a5d8',
  'Packaging & Supplies': '#94c7dc',
  'Equipment & Maintenance': '#e7b0a1',
  'Marketing & Fees': '#d9c8c0',
};

export const INCOME_CHANNEL_COLORS: Record<IncomeCategory, string> = {
  'Counter Sales': '#7ec4a7',
  'Wholesale Orders': '#8e9ad8',
  'Custom Cakes': '#efa3b4',
  'Coffee & Beverages': '#f2be86',
  'Catering & Events': '#b9a5d8',
  'Delivery Orders': '#94c7dc',
};

import { BakerySettings, Transaction } from '../types/bakery';
import { DEFAULT_SETTINGS, createSeedTransactions } from '../data/seedData';

const TRANSACTIONS_KEY = 'crumbledger_transactions_v2';
const SETTINGS_KEY = 'crumbledger_settings_v2';

export function loadTransactions(): Transaction[] {
  try {
    const raw = window.localStorage.getItem(TRANSACTIONS_KEY);
    if (!raw) {
      const seeded = createSeedTransactions();
      saveTransactions(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return createSeedTransactions();
    }
    return parsed as Transaction[];
  } catch {
    return createSeedTransactions();
  }
}

export function saveTransactions(transactions: Transaction[]): void {
  try {
    window.localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadSettings(): BakerySettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      saveSettings(DEFAULT_SETTINGS);
      return DEFAULT_SETTINGS;
    }
    const parsed = JSON.parse(raw) as Partial<BakerySettings>;
    return {
      bakeryName: parsed.bakeryName?.trim() || DEFAULT_SETTINGS.bakeryName,
      ownerName: parsed.ownerName?.trim() || DEFAULT_SETTINGS.ownerName,
      currency: parsed.currency || DEFAULT_SETTINGS.currency,
      budgets: {
        ...DEFAULT_SETTINGS.budgets,
        ...(parsed.budgets || {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: BakerySettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

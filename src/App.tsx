import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Menu, Plus } from 'lucide-react';
import { BakerySettings, Timeframe, Transaction, TransactionType, ViewRoute } from './types/bakery';
import { DEFAULT_SETTINGS, createSeedTransactions } from './data/seedData';
import { generateId, getTodayISO } from './utils/format';
import { loadSettings, loadTransactions, saveSettings, saveTransactions } from './utils/storage';
import { Sidebar } from './components/Sidebar';
import { OverviewView } from './components/OverviewView';
import { LedgerView } from './components/LedgerView';
import { ReportsView } from './components/ReportsView';
import { TransactionModal } from './components/TransactionModal';
import { ConfirmDialog } from './components/ConfirmDialog';

interface ToastState {
  message: string;
  undoTx?: Transaction;
}

const VIEW_LABELS: Record<ViewRoute, string> = {
  overview: 'Overview',
  ledger: 'All Entries',
  income: 'Income',
  expenses: 'Expenses',
  reports: 'Reports & Budgets',
};

export default function App() {
  const [transactions, setTransactions] = useState<Transaction[]>(() => loadTransactions());
  const [settings, setSettings] = useState<BakerySettings>(() => loadSettings());
  const [activeView, setActiveView] = useState<ViewRoute>('overview');
  const [timeframe, setTimeframe] = useState<Timeframe>('this-month');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [defaultModalType, setDefaultModalType] = useState<TransactionType>('income');

  // Confirmation dialogs
  const [confirmMode, setConfirmMode] = useState<'reset-sample' | 'clear-all' | null>(null);

  // Toast notifications (supports undo delete)
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((next: ToastState) => {
    setToast(next);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 4500);
  }, []);

  useEffect(() => {
    saveTransactions(transactions);
  }, [transactions]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // Quick keyboard shortcut: press "n" when not typing to log a new entry
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isEditable || modalOpen || confirmMode) return;
      if (e.key === 'n' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setEditingTx(null);
        setDefaultModalType(activeView === 'expenses' ? 'expense' : 'income');
        setModalOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeView, modalOpen, confirmMode]);

  const counts = useMemo(() => {
    let income = 0;
    let expenses = 0;
    for (const tx of transactions) {
      if (tx.type === 'income') income += 1;
      else expenses += 1;
    }
    return { all: transactions.length, income, expenses };
  }, [transactions]);

  const handleOpenNewEntry = (presetType?: TransactionType) => {
    setEditingTx(null);
    setDefaultModalType(
      presetType || (activeView === 'expenses' ? 'expense' : 'income')
    );
    setModalOpen(true);
  };

  const handleEditEntry = (tx: Transaction) => {
    setEditingTx(tx);
    setDefaultModalType(tx.type);
    setModalOpen(true);
  };

  const handleSaveTransaction = (
    data: Omit<Transaction, 'id' | 'createdAt'>,
    existingId?: string
  ) => {
    if (existingId) {
      setTransactions((prev) =>
        prev.map((tx) => (tx.id === existingId ? { ...tx, ...data } : tx))
      );
      showToast({ message: `Updated "${data.description}"` });
    } else {
      const created: Transaction = {
        ...data,
        id: generateId(),
        createdAt: new Date().toISOString(),
      };
      setTransactions((prev) => [created, ...prev]);
      showToast({
        message: `Added ${data.type === 'income' ? 'income' : 'expense'}: "${data.description}"`,
      });
    }
  };

  const handleDuplicateEntry = (tx: Transaction) => {
    const duplicate: Transaction = {
      ...tx,
      id: generateId(),
      date: getTodayISO(),
      reference: tx.reference ? `${tx.reference}-COPY` : '',
      createdAt: new Date().toISOString(),
    };
    setTransactions((prev) => [duplicate, ...prev]);
    showToast({ message: `Duplicated "${tx.description}" for today` });
  };

  const handleDeleteEntry = (tx: Transaction) => {
    setTransactions((prev) => prev.filter((item) => item.id !== tx.id));
    showToast({ message: `Deleted "${tx.description}"`, undoTx: tx });
  };

  const handleUndoDelete = () => {
    if (!toast?.undoTx) return;
    const restored = toast.undoTx;
    setTransactions((prev) => [restored, ...prev]);
    setToast(null);
  };

  const handleImportTransactions = (imported: Transaction[]) => {
    setTransactions((prev) => {
      const existingIds = new Set(prev.map((t) => t.id));
      const merged = imported.map((t) => ({
        ...t,
        id: t.id && !existingIds.has(t.id) ? t.id : generateId(),
        createdAt: t.createdAt || new Date().toISOString(),
      }));
      return [...merged, ...prev];
    });
    showToast({ message: `Imported ${imported.length} entries into your ledger` });
  };

  const handleConfirmAction = () => {
    if (confirmMode === 'reset-sample') {
      const seeded = createSeedTransactions();
      setTransactions(seeded);
      setSettings(DEFAULT_SETTINGS);
      showToast({ message: 'Sample bakery records restored' });
    } else if (confirmMode === 'clear-all') {
      setTransactions([]);
      showToast({ message: 'All entries cleared' });
    }
    setConfirmMode(null);
  };

  return (
    <div className="min-h-screen bg-[#faf6f4] text-[#33292e]">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        settings={settings}
        counts={counts}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <div className="print-full lg:pl-64 flex flex-col min-h-screen">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-20 bg-[#faf6f4]/90 backdrop-blur-sm border-b border-[#eae0dc] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-[#6c5e65] hover:text-[#33292e] hover:bg-[#f2e7ec] rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c07a8a]/40"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#7e6f77] hidden sm:inline whitespace-nowrap truncate max-w-[180px]">
                {settings.bakeryName}
              </span>
              <span className="text-[#d4c4ca] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#33292e] whitespace-nowrap">
                {VIEW_LABELS[activeView]}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleOpenNewEntry()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#a45d6d] hover:bg-[#914e5d] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a45d6d]/40 focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4" />
            Add Entry
          </button>
        </header>

        {/* Active View Viewport */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {activeView === 'overview' && (
            <OverviewView
              transactions={transactions}
              settings={settings}
              timeframe={timeframe}
              onChangeTimeframe={setTimeframe}
              onNavigate={setActiveView}
              onOpenNewEntry={handleOpenNewEntry}
              onEditEntry={handleEditEntry}
            />
          )}

          {(activeView === 'ledger' ||
            activeView === 'income' ||
            activeView === 'expenses') && (
            <LedgerView
              mode={
                activeView === 'income'
                  ? 'income'
                  : activeView === 'expenses'
                  ? 'expense'
                  : 'all'
              }
              transactions={transactions}
              settings={settings}
              onAddEntry={handleOpenNewEntry}
              onEditEntry={handleEditEntry}
              onDuplicateEntry={handleDuplicateEntry}
              onDeleteEntry={handleDeleteEntry}
            />
          )}

          {activeView === 'reports' && (
            <ReportsView
              transactions={transactions}
              settings={settings}
              onUpdateSettings={setSettings}
              onImportTransactions={handleImportTransactions}
              onRequestResetSample={() => setConfirmMode('reset-sample')}
              onRequestClearAll={() => setConfirmMode('clear-all')}
            />
          )}
        </main>

        <footer className="no-print px-4 sm:px-6 lg:px-8 py-4 border-t border-[#efe5e1] text-xs text-[#82727a] flex flex-wrap items-center justify-between gap-2 max-w-[1280px] w-full mx-auto">
          <span>{settings.bakeryName} · Saved locally in this browser</span>
          <span className="hidden sm:inline">Press N to quickly log a new entry</span>
        </footer>
      </div>

      {/* Add / Edit Drawer */}
      <TransactionModal
        open={modalOpen}
        editingTransaction={editingTx}
        defaultType={defaultModalType}
        currency={settings.currency}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveTransaction}
        onDelete={handleDeleteEntry}
      />

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        open={confirmMode === 'reset-sample'}
        title="Restore sample bakery data?"
        description="This will replace your current entries and settings with the default bakery sample ledger covering July to December 2026."
        confirmLabel="Restore sample data"
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmMode(null)}
      />

      <ConfirmDialog
        open={confirmMode === 'clear-all'}
        title="Clear all recorded entries?"
        description="Every income and expense transaction stored in this browser will be removed. Export a JSON or CSV backup first if you want to keep a copy."
        confirmLabel="Clear all entries"
        destructive
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmMode(null)}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-4 bg-[#3a2d33] text-[#fcf7f8] px-4 py-3 rounded-lg shadow-lg text-sm"
        >
          <span>{toast.message}</span>
          {toast.undoTx && (
            <button
              type="button"
              onClick={handleUndoDelete}
              className="text-[#f7c0cc] hover:text-[#fbd8e0] font-semibold whitespace-nowrap"
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}

import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  LayoutDashboard,
  X,
} from 'lucide-react';
import { BakerySettings, ViewRoute } from '../types/bakery';

const OWNER_AVATAR_URL = '/src/assets/images/bakery_owner_avatar_1798525213574.jpg';

interface SidebarProps {
  activeView: ViewRoute;
  onSelectView: (view: ViewRoute) => void;
  settings: BakerySettings;
  counts: {
    all: number;
    income: number;
    expenses: number;
  };
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: ViewRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'ledger', label: 'All Entries', icon: BookOpen },
  { id: 'income', label: 'Income', icon: ArrowDownLeft },
  { id: 'expenses', label: 'Expenses', icon: ArrowUpRight },
  { id: 'reports', label: 'Reports & Budgets', icon: BarChart3 },
];

export function Sidebar({
  activeView,
  onSelectView,
  settings,
  counts,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [avatarFailed, setAvatarFailed] = useState(false);

  const initials = settings.ownerName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const handleNav = (view: ViewRoute) => {
    onSelectView(view);
    onCloseMobile();
  };

  const getCount = (id: ViewRoute): number | null => {
    if (id === 'ledger') return counts.all;
    if (id === 'income') return counts.income;
    if (id === 'expenses') return counts.expenses;
    return null;
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#fffdfb] border-r border-[#eae0dc]">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-6 py-5 border-b border-[#efe6e2]">
        <button
          type="button"
          onClick={() => handleNav('overview')}
          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c07a8a]/40 rounded-sm"
        >
          <span className="font-display text-xl font-bold tracking-tight text-[#33292e] whitespace-nowrap block">
            CrumbLedger
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-2 -mr-2 text-[#7e6f77] hover:text-[#33292e] rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c07a8a]/40"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary Navigation */}
      <nav aria-label="Primary navigation" className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          const count = getCount(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c07a8a]/40 ${
                isActive
                  ? 'bg-[#f5e9ee] text-[#3a2831]'
                  : 'text-[#6c5e65] hover:bg-[#faf2f5] hover:text-[#33292e]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-[#9e5869]' : 'text-[#9c8c94]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {count !== null && (
                <span
                  className={`font-mono text-xs tabular-nums shrink-0 ${
                    isActive ? 'text-[#7c4d59]' : 'text-[#a3949b]'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Shop Profile Footer */}
      <div className="px-5 py-4 border-t border-[#efe6e2] bg-[#fcf7f8]">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full overflow-hidden shrink-0 bg-[#f0dfe5] flex items-center justify-center">
            {!avatarFailed ? (
              <img
                src={OWNER_AVATAR_URL}
                alt={settings.ownerName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-xs font-semibold text-[#6e4652]">{initials || 'BK'}</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#33292e] truncate">
              {settings.bakeryName}
            </p>
            <p className="text-xs text-[#7c6c74] truncate">
              {settings.ownerName} · {settings.currency}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="no-print hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {sidebarContent}
      </aside>

      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#33292e]/30 transition-opacity"
            aria-hidden="true"
            onClick={onCloseMobile}
          />
          <aside className="relative w-72 max-w-[85vw] h-full shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}

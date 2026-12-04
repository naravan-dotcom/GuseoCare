'use client';

import { roleLabelFor } from '@/lib/roles';

function CountBadge({ count, active = false }) {
  if (typeof count !== 'number') return null;

  return (
    <span
      className={`inline-flex min-w-6 shrink-0 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
        active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
      }`}
    >
      {count}
    </span>
  );
}

export default function DashboardNav({ user, tabs, activeTab, onTabChange }) {
  const roleLabel = roleLabelFor(user?.role);

  return (
    <>
      {/* Sidebar desktop */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0">
        <div className="sticky top-24 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 bg-slate-50 px-4 py-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Menu {roleLabel}
            </p>
            <p className="mt-0.5 truncate text-sm font-semibold text-slate-900">
              {user?.name}
            </p>
          </div>

          <nav className="space-y-1 p-2">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition ${
                    isActive
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="leading-snug">{tab.label}</span>
                  <CountBadge count={tab.count} active={isActive} />
                </button>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Navigasi mobile: scroll horizontal */}
      <div className="lg:hidden">
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Menu {roleLabel}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                  isActive
                    ? 'border-teal-600 bg-teal-600 text-white'
                    : 'border-slate-300 bg-white text-slate-600 hover:border-teal-500 hover:text-teal-700'
                }`}
              >
                {tab.label}
                <CountBadge count={tab.count} active={isActive} />
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}

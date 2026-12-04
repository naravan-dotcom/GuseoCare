'use client';

import Link from 'next/link';
import { useState } from 'react';
import { signOut } from 'next-auth/react';
import { roleLabelFor } from '@/lib/roles';

function getInitials(name = '') {
  const cleaned = String(name).trim();
  if (!cleaned) return 'U';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function Brand({ compact = false }) {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <img
        src="/guseocare-logo.png"
        alt="Logo GuseoCare"
        className={compact ? 'h-8 w-8 object-contain' : 'h-9 w-9 object-contain'}
      />
      <span
        className={`font-extrabold tracking-tight ${
          compact ? 'text-base' : 'text-lg'
        }`}
      >
        <span className="text-slate-900">Guseo</span>
        <span className="text-teal-600">Care</span>
      </span>
    </Link>
  );
}

function Avatar({ name, small = false }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-teal-600 font-bold text-white ${
        small ? 'h-7 w-7 text-[10px]' : 'h-10 w-10 text-xs'
      }`}
    >
      {getInitials(name)}
    </span>
  );
}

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
  const [loading, setLoading] = useState(false);
  const roleLabel = roleLabelFor(user?.role);

  async function handleLogout() {
    setLoading(true);
    try {
      await signOut({ callbackUrl: '/' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {/* Sidebar desktop */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0">
        <div className="sticky top-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 bg-slate-50 px-4 py-4">
            <Brand />
            <p className="mt-1 pl-[46px] text-[11px] font-medium text-slate-500">
              RS Pendidikan Universitas Guseo
            </p>
          </div>

          <div className="p-2">
            <Link
              href="/profile"
              className="flex items-center gap-3 rounded-xl px-2.5 py-2.5 transition hover:bg-slate-100"
            >
              <Avatar name={user?.name} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-slate-900">
                  {user?.name}
                </span>
                <span className="mt-0.5 block text-[11px] font-medium text-slate-500">
                  {roleLabel}
                </span>
              </span>
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="h-4 w-4 shrink-0 text-slate-400"
              >
                <path
                  fillRule="evenodd"
                  d="M8.22 5.22a.75.75 0 011.06 0l4.25 4.25a.75.75 0 010 1.06l-4.25 4.25a.75.75 0 01-1.06-1.06L11.94 10 8.22 6.28a.75.75 0 010-1.06z"
                  clipRule="evenodd"
                />
              </svg>
            </Link>
          </div>

          <div className="border-t border-slate-100 px-2 py-2">
            <p className="px-2 pb-1.5 pt-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Menu {roleLabel}
            </p>
            <nav className="space-y-1">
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

          <div className="space-y-1 border-t border-slate-100 p-2">
            <Link
              href="/"
              className="flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="h-4 w-4"
              >
                <path d="M10.75 2.75a.75.75 0 00-1.5 0v8.614L6.94 9.19a.75.75 0 00-1.06 1.06l4.5 4.5a.75.75 0 001.06 0l4.5-4.5a.75.75 0 00-1.06-1.06l-2.31 2.314V2.75z" />
                <path d="M3 12a.75.75 0 00-1.5 0v2A2.75 2.75 0 004.25 16.75h11.5A2.75 2.75 0 0018.5 14v-2a.75.75 0 00-1.5 0v2c0 .69-.56 1.25-1.25 1.25H4.25c-.69 0-1.25-.56-1.25-1.25v-2z" />
              </svg>
              Lihat Situs
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loading}
              className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2 text-left text-sm font-medium text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="h-4 w-4"
              >
                <path
                  fillRule="evenodd"
                  d="M3 4.25A2.25 2.25 0 015.25 2h5.5A2.25 2.25 0 0113 4.25v1.5a.75.75 0 01-1.5 0v-1.5a.75.75 0 00-.75-.75h-5.5a.75.75 0 00-.75.75v11.5c0 .414.336.75.75.75h5.5a.75.75 0 00.75-.75v-1.5a.75.75 0 011.5 0v1.5A2.25 2.25 0 0110.75 18h-5.5A2.25 2.25 0 013 15.75V4.25z"
                  clipRule="evenodd"
                />
                <path
                  fillRule="evenodd"
                  d="M19 10a.75.75 0 00-.75-.75H8.704l1.048-.943a.75.75 0 10-1.004-1.114l-2.5 2.25a.75.75 0 000 1.114l2.5 2.25a.75.75 0 101.004-1.114l-1.048-.943h9.546A.75.75 0 0019 10z"
                  clipRule="evenodd"
                />
              </svg>
              {loading ? 'Keluar...' : 'Keluar'}
            </button>
          </div>
        </div>
      </aside>

      {/* Header + navigasi mobile */}
      <div className="lg:hidden">
        <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm">
          <Brand compact />
          <div className="flex items-center gap-1.5">
            <Link
              href="/profile"
              className="flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-2.5 text-xs font-semibold text-slate-700 transition hover:border-teal-500 hover:text-teal-700"
            >
              <Avatar name={user?.name} small />
              <span className="max-w-[90px] truncate">{user?.name}</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loading}
              className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
            >
              {loading ? '...' : 'Keluar'}
            </button>
          </div>
        </div>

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

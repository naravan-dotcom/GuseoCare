'use client';

import Link from 'next/link';
import { useState } from 'react';
import { signOut } from 'next-auth/react';
import { ArrowUpRight, ChevronRight, LogOut } from 'lucide-react';
import { roleLabelFor } from '@/lib/roles';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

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

function UserAvatar({ name, small = false }) {
  return (
    <Avatar className={small ? 'size-7' : 'size-10'}>
      <AvatarFallback
        className={cn(
          'bg-teal-600 font-bold text-white',
          small ? 'text-[10px]' : 'text-xs'
        )}
      >
        {getInitials(name)}
      </AvatarFallback>
    </Avatar>
  );
}

function CountBadge({ count, active = false }) {
  if (typeof count !== 'number') return null;

  return (
    <Badge
      variant="secondary"
      className={cn(
        'h-5 min-w-6 justify-center rounded-full px-1.5 text-[11px] font-bold',
        active
          ? 'bg-white/20 text-white hover:bg-white/20'
          : 'bg-slate-100 text-slate-600 hover:bg-slate-100'
      )}
    >
      {count}
    </Badge>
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
              <UserAvatar name={user?.name} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-slate-900">
                  {user?.name}
                </span>
                <span className="mt-0.5 block text-[11px] font-medium text-slate-500">
                  {roleLabel}
                </span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-slate-400" />
            </Link>
          </div>

          <Separator />

          <div className="px-2 py-2">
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
                    className={cn(
                      'flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition',
                      isActive
                        ? 'bg-teal-600 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    )}
                  >
                    <span className="leading-snug">{tab.label}</span>
                    <CountBadge count={tab.count} active={isActive} />
                  </button>
                );
              })}
            </nav>
          </div>

          <Separator />

          <div className="space-y-1 p-2">
            <Button
              asChild
              variant="ghost"
              className="h-9 w-full justify-start gap-2 px-3.5 font-medium text-slate-600"
            >
              <Link href="/">
                <ArrowUpRight className="size-4" />
                Lihat Situs
              </Link>
            </Button>
            <Button
              variant="ghost"
              onClick={handleLogout}
              disabled={loading}
              className="h-9 w-full justify-start gap-2 px-3.5 font-medium text-rose-600 hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut className="size-4" />
              {loading ? 'Keluar...' : 'Keluar'}
            </Button>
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
              <UserAvatar name={user?.name} small />
              <span className="max-w-[90px] truncate">{user?.name}</span>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              disabled={loading}
              className="h-7 px-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700"
            >
              {loading ? '...' : 'Keluar'}
            </Button>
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
                className={cn(
                  'inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-semibold transition',
                  isActive
                    ? 'border-teal-600 bg-teal-600 text-white'
                    : 'border-slate-300 bg-white text-slate-600 hover:border-teal-500 hover:text-teal-700'
                )}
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

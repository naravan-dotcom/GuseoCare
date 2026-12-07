'use client';

import Link from 'next/link';
import { useState } from 'react';
import { signOut } from 'next-auth/react';
import {
  BarChart3,
  Building2,
  CalendarCheck2,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogOut,
  Package,
  UserRound,
  Users,
} from 'lucide-react';
import { getInitials } from '@/lib/format';
import { roleLabelFor } from '@/lib/roles';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';

const TAB_ICONS = {
  prescriptions: ClipboardList,
  medicines: Package,
  appointments: CalendarCheck2,
  users: Users,
  polis: Building2,
  analytics: BarChart3,
  queue: ClipboardList,
  records: FileText,
  schedules: CalendarDays,
};

function Brand() {
  return (
    <Link
      href="/"
      className="flex min-w-0 items-center gap-3 overflow-hidden group-data-[collapsible=icon]:hidden"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200">
        <img
          src="/guseocare-logo.png"
          alt="Logo GuseoCare"
          className="size-8 object-contain"
        />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-lg font-extrabold tracking-tight">
          <span className="text-slate-900">Guseo</span>
          <span className="text-teal-600">Care</span>
        </span>
        <span className="mt-0.5 block truncate text-[11px] font-medium text-slate-500">
          Klinik Pendidikan Universitas Guseo
        </span>
      </span>
    </Link>
  );
}

function UserAvatar({ name }) {
  return (
    <Avatar className="size-8 shrink-0 group-data-[collapsible=icon]:hidden">
      <AvatarFallback className="bg-teal-600 text-[10px] font-bold text-white">
        {getInitials(name)}
      </AvatarFallback>
    </Avatar>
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
    <TooltipProvider delayDuration={0}>
      <Sidebar collapsible="icon" variant="sidebar">

        {/* 1. HEADER (Brand, Trigger Manual, & Profil) */}
        <SidebarHeader className="gap-3 border-b border-sidebar-border px-4 py-3 group-data-[collapsible=icon]:px-2">

          {/* Tombol Trigger dengan Wrapper Manual */}
          <div className="flex min-h-11 items-center justify-between gap-3 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
            <div className="group-data-[collapsible=icon]:hidden">
              <Brand />
            </div>

            {/* Trigger saat Expanded (posisi di kanan) */}
            <div className="group-data-[collapsible=icon]:hidden">
              <SidebarTrigger />
            </div>

            {/* Trigger saat Collapsed (dibungkus div manual agar center sempurna) */}
            <div className="hidden w-full items-center justify-center group-data-[collapsible=icon]:flex">
              <SidebarTrigger />
            </div>
          </div>

          {/* Profil dengan Wrapper Kustom */}
          <SidebarMenu className="group-data-[collapsible=icon]:px-0">
            <SidebarMenuItem>
              <Link
                href="/profile"
                title={`${user?.name || 'Pengguna'} - ${roleLabel}`}
                className="flex h-14 w-full items-center gap-3 rounded-lg px-3 text-slate-900 hover:bg-slate-100 transition-colors group-data-[collapsible=icon]:h-11 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
              >
                {/* Mode Expanded: Tampil Avatar + Teks */}
                <div className="flex items-center gap-3 w-full group-data-[collapsible=icon]:hidden">
                  <UserAvatar name={user?.name} />
                  <span className="grid min-w-0 flex-1 leading-tight">
                    <span className="truncate text-sm font-semibold">{user?.name}</span>
                    <span className="truncate text-[11px] text-slate-500">{roleLabel}</span>
                  </span>
                  <ChevronRight className="ml-auto size-4 shrink-0 text-slate-400" />
                </div>

                {/* Mode Collapsed: Wrapper khusus yang nge-center ikon */}
                <div className="hidden w-full items-center justify-center group-data-[collapsible=icon]:flex">
                  <UserRound className="size-4 shrink-0" />
                </div>
              </Link>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        {/* 2. CONTENT (Daftar Menu Utama) */}
        <SidebarContent className="px-3 py-3 group-data-[collapsible=icon]:px-2">
          <SidebarGroup className="px-3 py-3 group-data-[collapsible=icon]:px-0">
            <SidebarGroupLabel className="px-3 text-[11px] group-data-[collapsible=icon]:hidden">
              Menu {roleLabel}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-2">
                {tabs.map((tab) => {
                  const Icon = TAB_ICONS[tab.id] || LayoutDashboard;
                  const isActive = activeTab === tab.id;

                  return (
                    <SidebarMenuItem key={tab.id}>
                      <button
                        type="button"
                        onClick={() => onTabChange(tab.id)}
                        title={typeof tab.count === 'number' ? `${tab.label} (${tab.count})` : tab.label}
                        className={cn(
                          'flex h-11 w-full items-center rounded-xl px-4 text-[15px] font-semibold transition-colors',
                          'group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0',
                          isActive
                            ? 'bg-teal-600 text-white hover:bg-teal-700'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        )}
                      >
                        {/* Mode Expanded: Ikon + Teks + Badge */}
                        <div className="flex items-center gap-3 w-full group-data-[collapsible=icon]:hidden">
                          <Icon className="size-4 shrink-0" />
                          <span className="truncate flex-1 text-left">{tab.label}</span>
                          {typeof tab.count === 'number' && (
                            <span className={cn(
                              'ml-auto rounded-full px-2 py-0.5 text-xs font-medium',
                              isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                            )}>
                              {tab.count}
                            </span>
                          )}
                        </div>

                        {/* Mode Collapsed: Ikon doang yang dipaksa di tengah */}
                        <div className="hidden w-full items-center justify-center group-data-[collapsible=icon]:flex">
                          <Icon className="size-4 shrink-0" />
                        </div>
                      </button>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        {/* 3. FOOTER (Tombol Keluar) */}
        <SidebarFooter className="gap-2 border-t border-sidebar-border p-3 group-data-[collapsible=icon]:px-2">
          <SidebarMenu className="gap-2">
            <SidebarMenuItem>
              <button
                type="button"
                disabled={loading}
                onClick={handleLogout}
                title="Keluar"
                className={cn(
                  "flex h-11 w-full items-center rounded-xl px-4 text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition-colors",
                  "group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
                )}
              >
                {/* Mode Expanded */}
                <div className="flex items-center gap-3 w-full group-data-[collapsible=icon]:hidden">
                  <LogOut className="size-4 shrink-0" />
                  <span className="truncate font-semibold">{loading ? 'Keluar...' : 'Keluar'}</span>
                </div>

                {/* Mode Collapsed */}
                <div className="hidden w-full items-center justify-center group-data-[collapsible=icon]:flex">
                  <LogOut className="size-4 shrink-0" />
                </div>
              </button>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>

        <SidebarRail />
      </Sidebar>
    </TooltipProvider>
  );
}

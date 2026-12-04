'use client';

import Link from 'next/link';
import { useState } from 'react';
import { signOut } from 'next-auth/react';
import {
  ArrowUpRight,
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

function getInitials(name = '') {
  const cleaned = String(name).trim();
  if (!cleaned) return 'U';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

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
          RS Pendidikan Universitas Guseo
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
          <SidebarHeader className="gap-3 border-b border-sidebar-border px-4 py-3">
            <div className="flex min-h-11 items-center justify-between gap-3 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
              <Brand />
              <SidebarTrigger className="ml-auto shrink-0 group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:ml-0" />
            </div>

            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  size="lg"
                  tooltip={`${user?.name || 'Pengguna'} - ${roleLabel}`}
                  className="h-14 px-3 group-data-[collapsible=icon]:size-10!"
                >
                  <Link href="/profile">
                    <UserAvatar name={user?.name} />
                    <UserRound className="hidden size-4 group-data-[collapsible=icon]:block" />
                    <span className="grid min-w-0 flex-1 leading-tight group-data-[collapsible=icon]:hidden">
                      <span className="truncate text-sm font-semibold">
                        {user?.name}
                      </span>
                      <span className="truncate text-[11px] text-slate-500">
                        {roleLabel}
                      </span>
                    </span>
                    <ChevronRight className="ml-auto size-4 shrink-0 text-slate-400 group-data-[collapsible=icon]:hidden" />
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>

          <SidebarContent className="px-3 py-3">
            <SidebarGroup className="px-3 py-3">
              <SidebarGroupLabel className="px-3 text-[11px]">Menu {roleLabel}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-2">
                  {tabs.map((tab) => {
                    const Icon = TAB_ICONS[tab.id] || LayoutDashboard;
                    const isActive = activeTab === tab.id;

                    return (
                      <SidebarMenuItem key={tab.id}>
                        <SidebarMenuButton
                          type="button"
                          isActive={isActive}
                          onClick={() => onTabChange(tab.id)}
                          tooltip={
                            typeof tab.count === 'number'
                              ? `${tab.label} (${tab.count})`
                              : tab.label
                          }
                          className={cn(
                            'h-11 rounded-xl px-4 text-[15px] font-semibold group-data-[collapsible=icon]:size-10!',
                            typeof tab.count === 'number' && 'pr-12',
                            isActive
                              ? 'bg-teal-600 text-white hover:bg-teal-700 hover:text-white data-active:bg-teal-600 data-active:text-white active:bg-teal-700 active:text-white'
                              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                          )}
                        >
                          <Icon className="size-4 shrink-0" />
                          <span className="truncate group-data-[collapsible=icon]:hidden">
                            {tab.label}
                          </span>
                        </SidebarMenuButton>

                        {typeof tab.count === 'number' && (
                          <SidebarMenuBadge
                            className={cn(
                              'rounded-full',
                              isActive
                                ? 'bg-white/20 text-white'
                                : 'bg-slate-100 text-slate-600'
                            )}
                          >
                            {tab.count}
                          </SidebarMenuBadge>
                        )}
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>

          <SidebarFooter className="gap-2 border-t border-sidebar-border p-3">
            <SidebarMenu className="gap-2">
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Lihat Situs" className="h-11 rounded-xl px-4 group-data-[collapsible=icon]:size-10!">
                  <Link href="/">
                    <ArrowUpRight className="size-4 shrink-0" />
                    <span className="truncate group-data-[collapsible=icon]:hidden">
                      Lihat Situs
                    </span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  type="button"
                  tooltip="Keluar"
                  disabled={loading}
                  onClick={handleLogout}
                  className="h-11 rounded-xl px-4 text-rose-600 hover:bg-rose-50 hover:text-rose-700 group-data-[collapsible=icon]:size-10!"
                >
                  <LogOut className="size-4 shrink-0" />
                  <span className="truncate group-data-[collapsible=icon]:hidden">
                    {loading ? 'Keluar...' : 'Keluar'}
                  </span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>

          <SidebarRail />
      </Sidebar>
    </TooltipProvider>
  );
}

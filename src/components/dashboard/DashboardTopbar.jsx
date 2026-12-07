'use client';

import { SidebarTrigger } from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';

export default function DashboardTopbar({ tabs = [], activeTab, title }) {
  const activeTabData = tabs.find((tab) => tab.id === activeTab);

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-slate-200 bg-white px-3 md:hidden">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mx-1 h-5" />
      <p className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-900">
        {title || activeTabData?.label || 'Dashboard'}
      </p>
    </header>
  );
}

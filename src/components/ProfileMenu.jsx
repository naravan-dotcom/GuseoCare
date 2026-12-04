'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { signOut } from 'next-auth/react';
import { ChevronDown, LogOut, UserRound } from 'lucide-react';
import { dashboardPathFor, roleLabelFor } from '@/lib/roles';
import { dashboardTabsFor } from '@/lib/dashboardTabs';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

function getInitials(name = '') {
  const cleaned = String(name).trim();
  if (!cleaned) return 'U';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export default function ProfileMenu({ user }) {
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);

  const dashboardHref = dashboardPathFor(user?.role, '/dashboard/pasien');
  const dashboardMenus = dashboardTabsFor(user?.role);
  const isOnProfile = pathname === '/profile';

  async function handleLogout() {
    setLoading(true);
    try {
      await signOut({ callbackUrl: '/' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          aria-label="Buka menu profil"
          className={`h-auto gap-2 rounded-full border py-1.5 pl-1.5 pr-3 text-sm font-semibold ${
            isOnProfile
              ? 'border-teal-600 bg-teal-50 text-teal-800 hover:bg-teal-50'
              : 'border-slate-200 bg-white text-slate-700 hover:border-teal-500 hover:bg-white hover:text-teal-700'
          }`}
        >
          <Avatar className="size-8">
            <AvatarFallback className="bg-teal-600 text-xs font-bold text-white">
              {getInitials(user.name)}
            </AvatarFallback>
          </Avatar>
          <span className="hidden max-w-[140px] truncate sm:block">
            {user.name}
          </span>
          <ChevronDown className="size-4 text-slate-400" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-72 rounded-2xl p-1.5">
        <DropdownMenuLabel className="px-3 py-2 font-normal">
          <span className="block truncate text-sm font-semibold text-slate-900">
            {user.name}
          </span>
          <span className="mt-0.5 block text-xs text-slate-500">
            {roleLabelFor(user.role)}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        <DropdownMenuLabel className="px-2 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Menu Dashboard
        </DropdownMenuLabel>
        {dashboardMenus.map((item) => (
          <DropdownMenuItem key={item.id} asChild>
            <Link href={`${dashboardHref}?tab=${item.id}`}>{item.label}</Link>
          </DropdownMenuItem>
        ))}

        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className={isOnProfile ? 'bg-teal-50 font-semibold text-teal-700' : undefined}>
          <Link href="/profile">
            <UserRound className="size-4" />
            Profil Saya
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          disabled={loading}
          onSelect={(event) => {
            event.preventDefault();
            handleLogout();
          }}
        >
          <LogOut className="size-4" />
          {loading ? 'Keluar...' : 'Keluar'}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

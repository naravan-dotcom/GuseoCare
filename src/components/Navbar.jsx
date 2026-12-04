'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import ProfileMenu from '@/components/ProfileMenu';
import { dashboardPathFor } from '@/lib/roles';

const NAV_ITEMS = [
  { id: 'beranda', label: 'Beranda', href: '/' },
  { id: 'dokter', label: 'Dokter', href: '/daftardokter' },
];

export default function Navbar({ user, variant = 'public' }) {
  const pathname = usePathname();
  const isApp = variant === 'app';
  const dashboardHref = dashboardPathFor(user?.role, '/dashboard/pasien');
  const brandHref = isApp && user ? dashboardHref : '/';

  const navItems = !isApp
    ? user
      ? [...NAV_ITEMS, { id: 'dashboard', label: 'Dashboard', href: dashboardHref }]
      : NAV_ITEMS
    : [];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href={brandHref} className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center overflow-hidden">
            <img
              src="/guseocare-logo.png"
              alt="Logo GuseoCare"
              className="h-full w-full scale-100 object-contain"
            />
          </div>
          <div className="leading-none">
            <span className="block text-[22px] font-extrabold tracking-tight">
              <span className="text-slate-900">Guseo</span>
              <span className="bg-teal-600 bg-clip-text text-transparent">
                Care
              </span>
            </span>
            <span className="mt-0.5 block text-[11px] font-medium tracking-wide text-slate-600">
              RS Pendidikan Universitas Guseo
            </span>
          </div>
        </Link>

        {/* Menu Navigasi dengan Indikator Aktif & Garis Bawah */}
        <nav className="hidden items-center gap-8 text-sm md:flex">
          {navItems.map((item) => {
            const isActive =
              item.href === '/'
                ? pathname === '/'
                : pathname?.startsWith(item.href);

            return (
              <Link
                key={item.id}
                href={item.href}
                className={`relative py-2 font-semibold transition-colors ${
                  isActive
                    ? 'text-teal-600'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                <span
                  className={`absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-teal-600 transition-transform duration-200 ${
                    isActive ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          {isApp && (
            <Link
              href="/"
              className="hidden rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 sm:inline-block"
            >
              Lihat Situs
            </Link>
          )}
          {user ? (
            <ProfileMenu user={user} showDashboardMenu={!isApp} />
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Masuk
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-700"
              >
                Daftar Pasien
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { signOut } from 'next-auth/react';
import { dashboardPathFor, roleLabelFor } from '@/lib/roles';
import { dashboardTabsFor } from '@/lib/dashboardTabs';

const NAV_ITEMS = [
  { id: 'beranda', label: 'Beranda', href: '/' },
  { id: 'dokter', label: 'Dokter', href: '/daftardokter' },
];

function getInitials(name = '') {
  const cleaned = String(name).trim();
  if (!cleaned) return 'U';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export default function Navbar({ user }) {
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const dashboardHref = dashboardPathFor(user?.role, '/dashboard/pasien');
  const dashboardMenus = user ? dashboardTabsFor(user.role) : [];
  const isOnDashboard = pathname?.startsWith('/dashboard');
  const isOnProfile = pathname === '/profile';

  const navItems = user
    ? [...NAV_ITEMS, { id: 'dashboard', label: 'Dashboard', href: dashboardHref }]
    : NAV_ITEMS;

  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === 'Escape') setMenuOpen(false);
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  async function handleLogout() {
    setLoading(true);
    try {
      await signOut({ callbackUrl: '/' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3">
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
          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className={`flex items-center gap-2 rounded-full border px-1.5 py-1.5 pr-3 text-sm font-semibold transition ${
                  menuOpen || isOnProfile
                    ? 'border-teal-600 bg-teal-50 text-teal-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-teal-500 hover:text-teal-700'
                }`}
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">
                  {getInitials(user.name)}
                </span>
                <span className="hidden max-w-[140px] truncate sm:block">
                  {user.name}
                </span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className={`h-4 w-4 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
                >
                  <path
                    fillRule="evenodd"
                    d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg"
                >
                  <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {user.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {roleLabelFor(user.role)}
                    </p>
                  </div>

                  <div className="py-1">
                    <p className="px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Menu Dashboard
                    </p>
                    {dashboardMenus.map((item) => (
                      <Link
                        key={item.id}
                        role="menuitem"
                        href={`${dashboardHref}?tab=${item.id}`}
                        className="block px-4 py-2 text-sm text-slate-700 transition hover:bg-teal-50 hover:text-teal-700"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>

                  <div className="border-t border-slate-100 py-1">
                    <Link
                      role="menuitem"
                      href="/profile"
                      className={`block px-4 py-2 text-sm transition hover:bg-teal-50 hover:text-teal-700 ${
                        isOnProfile
                          ? 'bg-teal-50 font-semibold text-teal-700'
                          : 'text-slate-700'
                      }`}
                    >
                      Profil Saya
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      disabled={loading}
                      className="block w-full px-4 py-2 text-left text-sm text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                    >
                      {loading ? 'Keluar...' : 'Keluar'}
                    </button>
                  </div>
                </div>
              )}
            </div>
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

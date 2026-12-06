import NextAuth from 'next-auth';
import { NextResponse } from 'next/server';
import authConfig from '@/auth.config';
import {
  dashboardPathFor,
  roleFromDashboardPath,
  ROLES,
} from '@/lib/roles';

const { auth } = NextAuth(authConfig);

const STAFF_ROLES = new Set([ROLES.ADMIN, ROLES.DOKTER]);
const STAFF_LANDING_PATHS = new Set(['/', '/daftardokter']);

// Next.js 16 mengganti konvensi "middleware" menjadi "proxy".
// Logic tetap sama: melindungi dashboard sesuai role, dan
// mengarahkan admin/dokter menjauh dari halaman publik.
export const proxy = auth((request) => {
  const { pathname } = request.nextUrl;
  const session = request.auth;
  const role = session?.user?.role;

  if (STAFF_ROLES.has(role) && STAFF_LANDING_PATHS.has(pathname)) {
    return NextResponse.redirect(new URL(dashboardPathFor(role), request.url));
  }

  const requiredRole = roleFromDashboardPath(pathname);

  if (requiredRole && role !== requiredRole) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    '/',
    '/daftardokter/:path*',
    '/dashboard/admin/:path*',
    '/dashboard/dokter/:path*',
    '/dashboard/pasien/:path*',
  ],
};

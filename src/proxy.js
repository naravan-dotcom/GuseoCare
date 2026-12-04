import NextAuth from 'next-auth';
import { NextResponse } from 'next/server';
import authConfig from '@/auth.config';
import { roleFromDashboardPath } from '@/lib/roles';

const { auth } = NextAuth(authConfig);

// Next.js 16 mengganti konvensi "middleware" menjadi "proxy".
// Logic tetap sama: hanya melindungi halaman dashboard sesuai role.
export const proxy = auth((request) => {
  const { pathname } = request.nextUrl;
  const session = request.auth;
  const requiredRole = roleFromDashboardPath(pathname);

  if (requiredRole && session?.user?.role !== requiredRole) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    '/dashboard/admin/:path*',
    '/dashboard/dokter/:path*',
    '/dashboard/pasien/:path*',
  ],
};

import NextAuth from 'next-auth';
import { NextResponse } from 'next/server';
import authConfig from '@/auth.config';
import { dashboardPathFor, roleFromDashboardPath } from '@/lib/roles';

const { auth } = NextAuth(authConfig);

export default auth((request) => {
  const { pathname } = request.nextUrl;
  const session = request.auth;
  const requiredRole = roleFromDashboardPath(pathname);

  if (requiredRole && session?.user?.role !== requiredRole) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if ((pathname === '/login' || pathname === '/register') && session) {
    return NextResponse.redirect(
      new URL(dashboardPathFor(session.user.role, '/'), request.url)
    );
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    '/dashboard/admin/:path*',
    '/dashboard/dokter/:path*',
    '/dashboard/pasien/:path*',
    '/login',
    '/register',
  ],
};

import 'server-only';

import { cache } from 'react';
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import pool from '@/lib/db';
import { dashboardPathFor } from '@/lib/roles';

export const getCurrentUser = cache(async () => {
  const session = await auth();
  const userId = session?.user?.user_id;

  if (!userId) return null;

  const result = await pool.query(
    `SELECT user_id, name, email, role, token_version, created_at
     FROM users
     WHERE user_id = $1`,
    [userId]
  );
  const user = result.rows[0];

  if (!user) return null;

  // Ganti password menaikkan token_version sehingga sesi lama otomatis
  // dianggap tidak valid meskipun cookie JWT-nya masih bertanda tangan sah.
  const tokenVersion = Number(session?.user?.token_version ?? 0);
  if (Number(user.token_version) !== tokenVersion) return null;

  return user;
});

export async function requirePageUser(roleOrRoles) {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/login');
  }

  if (roleOrRoles) {
    const roles = Array.isArray(roleOrRoles) ? roleOrRoles : [roleOrRoles];

    if (!roles.includes(user.role)) {
      redirect(dashboardPathFor(user.role, '/'));
    }
  }

  return user;
}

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
    `SELECT user_id, name, email, role, created_at
     FROM users
     WHERE user_id = $1`,
    [userId]
  );

  return result.rows[0] || null;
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

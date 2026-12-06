import 'server-only';

import { getCurrentUser } from '@/lib/session';
import { ApiError } from '@/lib/api/response';
import { ROLES } from '@/lib/roles';

export async function requireUser(message = 'Anda harus masuk terlebih dahulu.') {
  const user = await getCurrentUser();
  if (!user) throw new ApiError(message, 401);
  return user;
}

export async function requireRole(roleOrRoles, message = 'Anda tidak memiliki akses.') {
  const user = await requireUser();
  const roles = Array.isArray(roleOrRoles) ? roleOrRoles : [roleOrRoles];
  if (!roles.includes(user.role)) throw new ApiError(message, 403);
  return user;
}

export async function requireAdmin(message = 'Anda tidak memiliki akses.') {
  return requireRole(ROLES.ADMIN, message);
}

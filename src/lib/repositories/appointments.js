import { ROLES } from '@/lib/roles';

export function getUserScope(user) {
  if (user.role === ROLES.PASIEN) {
    return {
      whereClause: 'WHERE a.patient_id = $1',
      values: [user.user_id],
    };
  }

  if (user.role === ROLES.DOKTER) {
    return {
      whereClause: 'WHERE dp.user_id = $1',
      values: [user.user_id],
    };
  }

  return { whereClause: '', values: [] };
}

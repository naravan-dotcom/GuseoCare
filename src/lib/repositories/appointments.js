import { ROLES } from '@/lib/roles';

export function getUserScope(
  user,
  { appointmentAlias = 'a', doctorAlias = 'dp' } = {}
) {
  if (user.role === ROLES.PASIEN) {
    return {
      whereClause: `WHERE ${appointmentAlias}.patient_id = $1`,
      values: [user.user_id],
    };
  }

  if (user.role === ROLES.DOKTER) {
    return {
      whereClause: `WHERE ${doctorAlias}.user_id = $1`,
      values: [user.user_id],
    };
  }

  return { whereClause: '', values: [] };
}

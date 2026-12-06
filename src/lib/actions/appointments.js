import { requireRole, requireUser } from '@/lib/api/guard';
import { runAction } from '@/lib/actions/result';
import { revalidateDashboards } from '@/lib/actions/revalidate';
import { ROLES } from '@/lib/roles';
import {
  createAppointment,
  updateAppointment,
} from '@/lib/services/appointments';

export async function createAppointmentAction(input) {
  return runAction(async () => {
    const user = await requireRole(
      ROLES.PASIEN,
      'Hanya akun pasien yang dapat membuat janji temu.'
    );
    const result = await createAppointment(user, input);
    revalidateDashboards();
    return result;
  });
}

export async function updateAppointmentAction(aptId, input) {
  return runAction(async () => {
    const user = await requireUser();
    const result = await updateAppointment(user, aptId, input);
    revalidateDashboards();
    return result;
  });
}

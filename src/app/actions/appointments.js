'use server';

import { revalidatePath } from 'next/cache';
import { requireRole, requireUser } from '@/lib/api/guard';
import { runAction } from '@/lib/actions/result';
import { ROLES } from '@/lib/roles';
import {
  createAppointment,
  updateAppointment,
} from '@/lib/services/appointments';

function revalidateAppointments() {
  revalidatePath('/dashboard/admin');
  revalidatePath('/dashboard/dokter');
  revalidatePath('/dashboard/pasien');
}

export async function createAppointmentAction(input) {
  return runAction(async () => {
    const user = await requireRole(
      ROLES.PASIEN,
      'Hanya akun pasien yang dapat membuat janji temu.'
    );
    const result = await createAppointment(user, input);
    revalidateAppointments();
    return result;
  });
}

export async function updateAppointmentAction(aptId, input) {
  return runAction(async () => {
    const user = await requireUser();
    const result = await updateAppointment(user, aptId, input);
    revalidateAppointments();
    return result;
  });
}

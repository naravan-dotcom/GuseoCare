'use server';

import { requireAdmin } from '@/lib/api/guard';
import { runAction } from '@/lib/actions/result';
import { revalidateDashboards } from '@/lib/actions/revalidate';
import {
  createMedicine,
  deleteMedicine,
  updateMedicine,
} from '@/lib/services/medicines';
import {
  createPoli,
  deletePoli,
  updatePoli,
} from '@/lib/services/polis';
import { updatePrescriptionStatus } from '@/lib/services/prescriptions';
import {
  createUser,
  deleteUser,
  updateUser,
} from '@/lib/services/users';
import { updateAppointmentAction as updateAppointment } from '@/lib/actions/appointments';

const ADMIN_ONLY = 'Hanya admin yang dapat mengelola data ini.';

export async function updateAppointmentAction(aptId, input) {
  return updateAppointment(aptId, input);
}

export async function createUserAction(input) {
  return runAction(async () => {
    await requireAdmin(ADMIN_ONLY);
    const result = await createUser(input);
    revalidateDashboards(['/']);
    return result;
  });
}

export async function updateUserAction(userId, input) {
  return runAction(async () => {
    await requireAdmin(ADMIN_ONLY);
    const result = await updateUser(userId, input);
    revalidateDashboards(['/']);
    return result;
  });
}

export async function deleteUserAction(userId) {
  return runAction(async () => {
    const currentUser = await requireAdmin(ADMIN_ONLY);
    const result = await deleteUser(currentUser.user_id, userId);
    revalidateDashboards(['/']);
    return result;
  });
}

export async function createMedicineAction(input) {
  return runAction(async () => {
    await requireAdmin(ADMIN_ONLY);
    const result = await createMedicine(input);
    revalidateDashboards();
    return result;
  });
}

export async function updateMedicineAction(medId, input) {
  return runAction(async () => {
    await requireAdmin(ADMIN_ONLY);
    const result = await updateMedicine(medId, input);
    revalidateDashboards();
    return result;
  });
}

export async function deleteMedicineAction(medId) {
  return runAction(async () => {
    await requireAdmin(ADMIN_ONLY);
    const result = await deleteMedicine(medId);
    revalidateDashboards();
    return result;
  });
}

export async function createPoliAction(input) {
  return runAction(async () => {
    await requireAdmin(ADMIN_ONLY);
    const result = await createPoli(input);
    revalidateDashboards(['/']);
    return result;
  });
}

export async function updatePoliAction(poliId, input) {
  return runAction(async () => {
    await requireAdmin(ADMIN_ONLY);
    const result = await updatePoli(poliId, input);
    revalidateDashboards(['/']);
    return result;
  });
}

export async function deletePoliAction(poliId) {
  return runAction(async () => {
    await requireAdmin(ADMIN_ONLY);
    const result = await deletePoli(poliId);
    revalidateDashboards(['/']);
    return result;
  });
}

export async function updatePrescriptionStatusAction(prsId, status) {
  return runAction(async () => {
    await requireAdmin('Hanya admin/farmasi yang dapat memproses status resep.');
    const result = await updatePrescriptionStatus(prsId, status);
    revalidateDashboards();
    return result;
  });
}

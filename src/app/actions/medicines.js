'use server';

import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/api/guard';
import { runAction } from '@/lib/actions/result';
import { ROLES } from '@/lib/roles';
import {
  createMedicine,
  deleteMedicine,
  updateMedicine,
} from '@/lib/services/medicines';

async function requireAdmin() {
  return await requireRole(
    ROLES.ADMIN,
    'Hanya admin yang dapat mengelola data obat.'
  );
}

function revalidateMedicines() {
  revalidatePath('/dashboard/admin');
  revalidatePath('/dashboard/dokter');
}

export async function createMedicineAction(input) {
  return runAction(async () => {
    await requireAdmin();
    const result = await createMedicine(input);
    revalidateMedicines();
    return result;
  });
}

export async function updateMedicineAction(medId, input) {
  return runAction(async () => {
    await requireAdmin();
    const result = await updateMedicine(medId, input);
    revalidateMedicines();
    return result;
  });
}

export async function deleteMedicineAction(medId) {
  return runAction(async () => {
    await requireAdmin();
    const result = await deleteMedicine(medId);
    revalidateMedicines();
    return result;
  });
}

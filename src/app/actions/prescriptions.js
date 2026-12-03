'use server';

import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/api/guard';
import { runAction } from '@/lib/actions/result';
import { ROLES } from '@/lib/roles';
import { updatePrescriptionStatus } from '@/lib/services/prescriptions';

export async function updatePrescriptionStatusAction(prsId, status) {
  return runAction(async () => {
    await requireRole(
      ROLES.ADMIN,
      'Hanya admin/farmasi yang dapat memproses status resep.'
    );
    const result = await updatePrescriptionStatus(prsId, status);
    revalidatePath('/dashboard/admin');
    revalidatePath('/dashboard/pasien');
    return result;
  });
}

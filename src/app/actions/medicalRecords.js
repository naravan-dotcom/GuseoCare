'use server';

import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/api/guard';
import { runAction } from '@/lib/actions/result';
import { ROLES } from '@/lib/roles';
import { createMedicalRecord } from '@/lib/services/medicalRecords';

export async function createMedicalRecordAction(input) {
  return runAction(async () => {
    const user = await requireRole(
      ROLES.DOKTER,
      'Hanya dokter yang dapat menginput rekam medis.'
    );
    const result = await createMedicalRecord(user, input);
    revalidatePath('/dashboard/admin');
    revalidatePath('/dashboard/dokter');
    revalidatePath('/dashboard/pasien');
    return result;
  });
}

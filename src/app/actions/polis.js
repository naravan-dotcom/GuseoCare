'use server';

import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/api/guard';
import { runAction } from '@/lib/actions/result';
import { ROLES } from '@/lib/roles';
import {
  createPoli,
  deletePoli,
  updatePoli,
} from '@/lib/services/polis';

async function requireAdmin() {
  return await requireRole(
    ROLES.ADMIN,
    'Hanya admin yang dapat mengelola poliklinik.'
  );
}

function revalidatePolis() {
  revalidatePath('/dashboard/admin');
  revalidatePath('/');
}

export async function createPoliAction(input) {
  return runAction(async () => {
    await requireAdmin();
    const result = await createPoli(input);
    revalidatePolis();
    return result;
  });
}

export async function updatePoliAction(poliId, input) {
  return runAction(async () => {
    await requireAdmin();
    const result = await updatePoli(poliId, input);
    revalidatePolis();
    return result;
  });
}

export async function deletePoliAction(poliId) {
  return runAction(async () => {
    await requireAdmin();
    const result = await deletePoli(poliId);
    revalidatePolis();
    return result;
  });
}

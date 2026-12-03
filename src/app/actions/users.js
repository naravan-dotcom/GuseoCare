'use server';

import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/api/guard';
import { runAction } from '@/lib/actions/result';
import { ROLES } from '@/lib/roles';
import {
  createUser,
  deleteUser,
  updateUser,
} from '@/lib/services/users';

async function requireAdmin() {
  return await requireRole(
    ROLES.ADMIN,
    'Hanya admin yang dapat mengelola pengguna.'
  );
}

function revalidateUsers() {
  revalidatePath('/dashboard/admin');
  revalidatePath('/');
}

export async function createUserAction(input) {
  return runAction(async () => {
    await requireAdmin();
    const result = await createUser(input);
    revalidateUsers();
    return result;
  });
}

export async function updateUserAction(userId, input) {
  return runAction(async () => {
    await requireAdmin();
    const result = await updateUser(userId, input);
    revalidateUsers();
    return result;
  });
}

export async function deleteUserAction(userId) {
  return runAction(async () => {
    const currentUser = await requireAdmin();
    const result = await deleteUser(currentUser.user_id, userId);
    revalidateUsers();
    return result;
  });
}

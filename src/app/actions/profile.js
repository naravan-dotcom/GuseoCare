'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/api/guard';
import { runAction } from '@/lib/actions/result';
import { updateProfile } from '@/lib/services/profile';

export async function updateProfileAction(input) {
  return runAction(async () => {
    const user = await requireUser();
    const result = await updateProfile(user, input);
    revalidatePath('/profile');
    revalidatePath('/dashboard/admin');
    revalidatePath('/dashboard/dokter');
    revalidatePath('/dashboard/pasien');
    revalidatePath('/');
    return result;
  });
}

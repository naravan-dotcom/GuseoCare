'use server';

import { requireUser } from '@/lib/api/guard';
import { runAction } from '@/lib/actions/result';
import { revalidateDashboards } from '@/lib/actions/revalidate';
import { updateProfile } from '@/lib/services/profile';

export async function updateProfileAction(input) {
  return runAction(async () => {
    const user = await requireUser();
    const result = await updateProfile(user, input);
    revalidateDashboards(['/profile', '/']);
    return result;
  });
}

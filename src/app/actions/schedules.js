'use server';

import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/api/guard';
import { runAction } from '@/lib/actions/result';
import { ROLES } from '@/lib/roles';
import {
  createSchedule,
  deleteSchedule,
  updateSchedule,
} from '@/lib/services/schedules';

async function requireDoctor() {
  return await requireRole(
    ROLES.DOKTER,
    'Hanya dokter yang dapat mengelola jadwal praktik.'
  );
}

function revalidateSchedules() {
  revalidatePath('/dashboard/dokter');
  revalidatePath('/dashboard/pasien');
  revalidatePath('/');
}

export async function createScheduleAction(input) {
  return runAction(async () => {
    const user = await requireDoctor();
    const result = await createSchedule(user, input);
    revalidateSchedules();
    return result;
  });
}

export async function updateScheduleAction(scheduleId, input) {
  return runAction(async () => {
    const user = await requireDoctor();
    const result = await updateSchedule(user, scheduleId, input);
    revalidateSchedules();
    return result;
  });
}

export async function deleteScheduleAction(scheduleId) {
  return runAction(async () => {
    const user = await requireDoctor();
    const result = await deleteSchedule(user, scheduleId);
    revalidateSchedules();
    return result;
  });
}

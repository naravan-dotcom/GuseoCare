'use server';

import { requireRole } from '@/lib/api/guard';
import { runAction } from '@/lib/actions/result';
import { revalidateDashboards } from '@/lib/actions/revalidate';
import { ROLES } from '@/lib/roles';
import { createMedicalRecord } from '@/lib/services/medicalRecords';
import {
  createSchedule,
  deleteSchedule,
  updateSchedule,
} from '@/lib/services/schedules';
import { updateAppointmentAction as updateAppointment } from '@/lib/actions/appointments';

export async function updateAppointmentAction(aptId, input) {
  return updateAppointment(aptId, input);
}

async function requireDoctor() {
  return requireRole(
    ROLES.DOKTER,
    'Hanya dokter yang dapat mengelola jadwal praktik.'
  );
}

export async function createMedicalRecordAction(input) {
  return runAction(async () => {
    const user = await requireRole(
      ROLES.DOKTER,
      'Hanya dokter yang dapat menginput rekam medis.'
    );
    const result = await createMedicalRecord(user, input);
    revalidateDashboards();
    return result;
  });
}

export async function createScheduleAction(input) {
  return runAction(async () => {
    const user = await requireDoctor();
    const result = await createSchedule(user, input);
    revalidateDashboards(['/']);
    return result;
  });
}

export async function updateScheduleAction(scheduleId, input) {
  return runAction(async () => {
    const user = await requireDoctor();
    const result = await updateSchedule(user, scheduleId, input);
    revalidateDashboards(['/']);
    return result;
  });
}

export async function deleteScheduleAction(scheduleId) {
  return runAction(async () => {
    const user = await requireDoctor();
    const result = await deleteSchedule(user, scheduleId);
    revalidateDashboards(['/']);
    return result;
  });
}

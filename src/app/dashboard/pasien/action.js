'use server';

import {
  createAppointmentAction as createAppointment,
  updateAppointmentAction as updateAppointment,
} from '@/lib/actions/appointments';

export async function createAppointmentAction(input) {
  return createAppointment(input);
}

export async function updateAppointmentAction(aptId, input) {
  return updateAppointment(aptId, input);
}

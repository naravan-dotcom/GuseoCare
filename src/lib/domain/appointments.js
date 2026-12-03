import {
  ACTIVE_APPOINTMENT_STATUSES,
  APPOINTMENT_STATUS,
  HISTORY_APPOINTMENT_STATUSES,
} from '@/lib/constants';

export const ALLOWED_APPOINTMENT_TRANSITIONS = Object.freeze({
  [APPOINTMENT_STATUS.PENDING]: [
    APPOINTMENT_STATUS.APPROVED,
    APPOINTMENT_STATUS.REJECTED,
    APPOINTMENT_STATUS.CANCELLED,
  ],
  [APPOINTMENT_STATUS.APPROVED]: [
    APPOINTMENT_STATUS.DONE,
    APPOINTMENT_STATUS.CANCELLED,
  ],
  [APPOINTMENT_STATUS.REJECTED]: [],
  [APPOINTMENT_STATUS.CANCELLED]: [],
  [APPOINTMENT_STATUS.DONE]: [],
});

export function appointmentDate(appointment) {
  return (
    appointment?.booking_date ??
    appointment?.apt_date ??
    appointment?.bookingDate ??
    appointment?.date ??
    null
  );
}

export function isActiveAppointment(appointment) {
  return ACTIVE_APPOINTMENT_STATUSES.includes(appointment?.status);
}

export function isHistoryAppointment(appointment) {
  return HISTORY_APPOINTMENT_STATUSES.includes(appointment?.status);
}

export function canTransitionAppointment(fromStatus, toStatus) {
  return (
    ALLOWED_APPOINTMENT_TRANSITIONS[fromStatus]?.includes(toStatus) || false
  );
}

export function sortAppointments(appointments = []) {
  return [...appointments].sort((a, b) => {
    const aActive = isActiveAppointment(a);
    const bActive = isActiveAppointment(b);
    if (aActive !== bActive) return aActive ? -1 : 1;

    const dateA = new Date(appointmentDate(a)).getTime();
    const dateB = new Date(appointmentDate(b)).getTime();

    if (aActive && bActive) {
      if (dateA !== dateB) return dateA - dateB;
      return String(a.start_time).localeCompare(String(b.start_time));
    }

    if (dateA !== dateB) return dateB - dateA;
    return Number(b.apt_id) - Number(a.apt_id);
  });
}

export function filterAppointmentsByStatus(appointments = [], filter = 'all') {
  if (filter === 'all') return appointments;
  if (filter === 'active') return appointments.filter(isActiveAppointment);
  if (filter === 'history') return appointments.filter(isHistoryAppointment);
  if (filter === 'closed') {
    return appointments.filter(
      (appointment) =>
        appointment.status === APPOINTMENT_STATUS.REJECTED ||
        appointment.status === APPOINTMENT_STATUS.CANCELLED
    );
  }
  return appointments.filter((appointment) => appointment.status === filter);
}

export function countAppointments(appointments = []) {
  return appointments.reduce(
    (counts, appointment) => {
      counts.all += 1;
      if (appointment.status === APPOINTMENT_STATUS.PENDING) counts.pending += 1;
      if (appointment.status === APPOINTMENT_STATUS.APPROVED) counts.approved += 1;
      if (appointment.status === APPOINTMENT_STATUS.DONE) counts.done += 1;
      if (isActiveAppointment(appointment)) counts.active += 1;
      if (isHistoryAppointment(appointment)) counts.history += 1;
      return counts;
    },
    { all: 0, active: 0, history: 0, pending: 0, approved: 0, done: 0 }
  );
}

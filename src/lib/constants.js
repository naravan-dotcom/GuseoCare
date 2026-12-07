export const MIN_PASSWORD_LENGTH = 8;
export const LOGIN_MAX_ATTEMPTS = 5;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const BCRYPT_ROUNDS = 10;
export const PAGE_SIZE = 10;
export const DEFAULT_SCHEDULE_DURATION = 30;
export const LOGIN_PATH = '/login';

export const PRACTICE_DAYS = Object.freeze([
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
  'Minggu',
]);

export const DAY_NAMES = Object.freeze([
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
]);

export const APPOINTMENT_STATUS = Object.freeze({
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  CANCELLED: 'cancelled',
  DONE: 'done',
});

export const ACTIVE_APPOINTMENT_STATUSES = Object.freeze([
  APPOINTMENT_STATUS.PENDING,
  APPOINTMENT_STATUS.APPROVED,
]);

export const HISTORY_APPOINTMENT_STATUSES = Object.freeze([
  APPOINTMENT_STATUS.DONE,
  APPOINTMENT_STATUS.REJECTED,
  APPOINTMENT_STATUS.CANCELLED,
]);

export const PRESCRIPTION_STATUS = Object.freeze({
  WAITING: 'menunggu diproses',
  READY: 'siap diambil',
  TAKEN: 'sudah diambil',
});

export const MEDICINE_TYPES = Object.freeze(['biasa', 'keras']);

import { DAY_NAMES } from '@/lib/constants';

function parseDateInput(dateInput) {
  if (!dateInput) return null;

  if (dateInput instanceof Date) {
    return Number.isNaN(dateInput.getTime()) ? null : dateInput;
  }

  if (typeof dateInput === 'string') {
    const dateOnly = dateInput.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (dateOnly) {
      const [, year, month, day] = dateOnly.map(Number);
      const parsed = new Date(year, month - 1, day);
      return Number.isNaN(parsed.getTime()) ? null : parsed;
    }
  }

  const parsed = new Date(dateInput);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatDateID(dateInput, { weekday = true } = {}) {
  const date = parseDateInput(dateInput);
  if (!date) return '-';

  return date.toLocaleDateString('id-ID', {
    ...(weekday ? { weekday: 'long' } : {}),
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatDateShort(dateInput) {
  const date = parseDateInput(dateInput);
  if (!date) return '-';

  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function toDateInputValue(dateInput) {
  const date = parseDateInput(dateInput);
  if (!date) return dateInput ? String(dateInput).slice(0, 10) : '';

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayDateInput() {
  return toDateInputValue(new Date());
}

export function getDayNameFromDate(dateInput) {
  const date = parseDateInput(dateInput);
  return date ? DAY_NAMES[date.getDay()] : '';
}

export function formatTime(timeInput) {
  return timeInput ? String(timeInput).slice(0, 5) : '';
}

export function getInitials(name, { stripTitle = false } = {}) {
  let cleaned = String(name ?? '').trim();

  if (stripTitle) {
    cleaned = cleaned.replace(/^(dr\.?|drg\.?|prof\.?)\s+/i, '').split(',')[0].trim();
  }

  if (!cleaned) return stripTitle ? 'DR' : 'U';

  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function formatEndTime(startTime, duration = 30) {
  if (!startTime) return '';

  const [hours, minutes] = String(startTime).split(':').map(Number);
  const totalMinutes = hours * 60 + minutes + Number(duration);
  const endHours = String(Math.floor(totalMinutes / 60) % 24).padStart(2, '0');
  const endMinutes = String(totalMinutes % 60).padStart(2, '0');
  return `${endHours}:${endMinutes}`;
}

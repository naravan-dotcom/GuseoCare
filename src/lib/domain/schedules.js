import { PRACTICE_DAYS } from '@/lib/constants';
import { getDayNameFromDate } from '@/lib/format';

const TIME_PATTERN = /^(\d{2}):(\d{2})(?::(\d{2}))?$/;

function isValidTime(startTime) {
  const match = TIME_PATTERN.exec(startTime || '');
  if (!match) return false;

  const [, hours, minutes, seconds] = match;
  return (
    Number(hours) <= 23 &&
    Number(minutes) <= 59 &&
    (seconds === undefined || Number(seconds) <= 59)
  );
}

export function validateScheduleInput({ day, start_time: startTime } = {}) {
  if (!day || !PRACTICE_DAYS.includes(day)) {
    return { error: 'Hari praktik tidak valid.' };
  }

  if (!isValidTime(startTime)) {
    return { error: 'Format jam mulai tidak valid (contoh: 09:00).' };
  }

  return {
    value: {
      day,
      startTime: startTime.length === 5 ? `${startTime}:00` : startTime,
    },
  };
}

export function dateMatchesSchedule(dateInput, schedule) {
  return Boolean(
    dateInput && schedule?.day && getDayNameFromDate(dateInput) === schedule.day
  );
}

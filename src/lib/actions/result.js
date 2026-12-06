import { ApiError } from '@/lib/api/response';
import { mapDbErrorToMessage } from '@/lib/errors/pg';

export function getActionErrorMessage(error) {
  if (error instanceof ApiError) {
    return error.message;
  }

  const dbMessage = mapDbErrorToMessage(error);
  if (dbMessage) {
    return dbMessage;
  }

  if (process.env.NODE_ENV !== 'production') {
    console.error(error);
  }

  return 'Terjadi kesalahan pada server.';
}

export async function runAction(callback) {
  try {
    const result = await callback();
    return { ok: true, ...(result || {}) };
  } catch (error) {
    return { ok: false, error: getActionErrorMessage(error) };
  }
}

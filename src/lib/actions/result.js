import { ApiError } from '@/lib/api/response';

export function getActionErrorMessage(error) {
  if (error instanceof ApiError) {
    return error.message;
  }

  if (error?.code === '23505') {
    return 'Data yang sama sudah ada. Gunakan nilai lain.';
  }

  if (error?.code === '23001' || error?.code === '23503') {
    return 'Data tidak dapat diproses karena masih terhubung dengan data lain.';
  }

  if (error?.code === '23514') {
    return 'Nilai data tidak memenuhi aturan yang berlaku.';
  }

  return error?.message || 'Terjadi kesalahan pada server.';
}

export async function runAction(callback) {
  try {
    const result = await callback();
    return { ok: true, ...(result || {}) };
  } catch (error) {
    return { ok: false, error: getActionErrorMessage(error) };
  }
}

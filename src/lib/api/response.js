import { NextResponse } from 'next/server';

export class ApiError extends Error {
  constructor(message, status = 500) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function jsonError(message, status = 500) {
  return NextResponse.json({ error: message }, { status });
}

export function handleApiError(error) {
  if (error instanceof ApiError) {
    return jsonError(error.message, error.status);
  }

  if (error?.code === '23505') {
    return jsonError('Data yang sama sudah ada. Gunakan nilai lain.', 409);
  }

  if (error?.code === '23001' || error?.code === '23503') {
    return jsonError('Data tidak dapat diproses karena masih terhubung dengan data lain.', 400);
  }

  if (error?.code === '23514') {
    return jsonError('Nilai data tidak memenuhi aturan yang berlaku.', 400);
  }

  return jsonError(
    error?.message || 'Terjadi kesalahan pada server.',
    error?.status || 500
  );
}

export function apiRoute(handler) {
  return async function routeHandler(...args) {
    try {
      return await handler(...args);
    } catch (error) {
      return handleApiError(error);
    }
  };
}

export function assertRequiredFields(values, message) {
  if (Object.values(values).some((value) => !value)) {
    throw new ApiError(message, 400);
  }
}

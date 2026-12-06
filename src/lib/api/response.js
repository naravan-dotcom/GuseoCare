import { NextResponse } from 'next/server';
import { mapDbErrorToMessage } from '@/lib/errors/pg';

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

  const dbMessage = mapDbErrorToMessage(error);
  if (dbMessage) {
    return jsonError(dbMessage, error?.code === '23505' ? 409 : 400);
  }

  if (process.env.NODE_ENV !== 'production') {
    console.error(error);
  }

  return jsonError('Terjadi kesalahan pada server.', 500);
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


import { NextResponse } from 'next/server';
import { apiRoute } from '@/lib/api/response';
import { registerPatient } from '@/lib/services/users';

export const POST = apiRoute(async (request) => {
  const body = await request.json();
  const user = await registerPatient(body);

  return NextResponse.json(
    { message: 'Registrasi berhasil! Silakan login.', user },
    { status: 201 }
  );
});

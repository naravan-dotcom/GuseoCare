import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api/guard';
import { apiRoute } from '@/lib/api/response';
import { changePassword } from '@/lib/services/passwords';

export const PATCH = apiRoute(async (request) => {
  const session = await requireUser('Unauthorized. Silakan login terlebih dahulu.');
  const { oldPassword, newPassword } = await request.json();

  await changePassword(session.user_id, oldPassword, newPassword);

  return NextResponse.json({ message: 'Password berhasil diperbarui.' });
});

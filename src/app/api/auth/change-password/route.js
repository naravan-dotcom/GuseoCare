import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import pool from '@/lib/db';
import { requireUser } from '@/lib/api/guard';
import { apiRoute, ApiError } from '@/lib/api/response';
import { MIN_PASSWORD_LENGTH } from '@/lib/constants';

export const PATCH = apiRoute(async (request) => {
  const session = await requireUser('Unauthorized. Silakan login terlebih dahulu.');
  const { oldPassword, newPassword } = await request.json();

  if (!oldPassword || !newPassword) {
    throw new ApiError('Password lama dan password baru wajib diisi.', 400);
  }

  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    throw new ApiError(
      `Password baru minimal ${MIN_PASSWORD_LENGTH} karakter.`,
      400
    );
  }

  const userRes = await pool.query(
    'SELECT user_id, password FROM users WHERE user_id = $1',
    [session.user_id]
  );
  const user = userRes.rows[0];

  if (!user) {
    throw new ApiError('User tidak ditemukan.', 404);
  }

  const isMatch = await bcrypt.compare(oldPassword, user.password);
  if (!isMatch) {
    throw new ApiError('Password lama tidak sesuai.', 401);
  }

  const hashedNewPassword = await bcrypt.hash(newPassword, 10);
  await pool.query('UPDATE users SET password = $1 WHERE user_id = $2', [
    hashedNewPassword,
    session.user_id,
  ]);

  return NextResponse.json({ message: 'Password berhasil diperbarui.' });
});

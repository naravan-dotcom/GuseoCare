import bcrypt from 'bcryptjs';
import { ApiError } from '@/lib/api/response';
import { BCRYPT_ROUNDS, MIN_PASSWORD_LENGTH } from '@/lib/constants';
import { withTransaction } from '@/lib/db/transaction';

export async function changePassword(userId, oldPassword, newPassword) {
  if (!oldPassword || !newPassword) {
    throw new ApiError('Password lama dan password baru wajib diisi.', 400);
  }

  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    throw new ApiError(
      `Password baru minimal ${MIN_PASSWORD_LENGTH} karakter.`,
      400
    );
  }

  await withTransaction(async (client) => {
    const userRes = await client.query(
      `SELECT user_id, password
       FROM users
       WHERE user_id = $1
       FOR UPDATE`,
      [userId]
    );
    const user = userRes.rows[0];

    if (!user) {
      throw new ApiError('User tidak ditemukan.', 404);
    }

    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      throw new ApiError('Password lama tidak sesuai.', 401);
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await client.query(
      `UPDATE users
       SET password = $1, token_version = token_version + 1
       WHERE user_id = $2`,
      [hashedNewPassword, userId]
    );
  });
}

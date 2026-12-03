import pool from '@/lib/db';
import { ApiError } from '@/lib/api/response';
import { withTransaction } from '@/lib/db/transaction';
import { ROLES } from '@/lib/roles';

export async function getProfile(userId) {
  const result = await pool.query(
    `SELECT
       u.user_id,
       u.name,
       u.email,
       u.role,
       u.created_at,
       dp.doctor_id,
       dp.poli_id,
       dp.bio,
       p.name AS poli_name
     FROM users u
     LEFT JOIN doctor_profiles dp ON u.user_id = dp.user_id
     LEFT JOIN polis p ON dp.poli_id = p.poli_id
     WHERE u.user_id = $1`,
    [userId]
  );

  if (result.rows.length === 0) {
    throw new ApiError('Data pengguna tidak ditemukan.', 404);
  }

  return result.rows[0];
}

export async function updateProfile(user, input) {
  const { name, email, bio } = input;

  if (!name?.trim() || !email?.trim()) {
    throw new ApiError('Nama lengkap dan email wajib diisi.', 400);
  }

  const profile = await withTransaction(async (client) => {
    const updateRes = await client.query(
      `UPDATE users
       SET name = $1, email = $2
       WHERE user_id = $3
       RETURNING user_id, name, email, role, created_at`,
      [name.trim(), email.trim().toLowerCase(), user.user_id]
    );

    if (user.role === ROLES.DOKTER) {
      await client.query(
        `UPDATE doctor_profiles
         SET bio = $1
         WHERE user_id = $2`,
        [bio?.trim() || null, user.user_id]
      );
    }

    return updateRes.rows[0];
  });

  return {
    message: 'Informasi profil berhasil diperbarui.',
    profile,
  };
}

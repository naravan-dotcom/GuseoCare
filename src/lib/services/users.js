import bcrypt from 'bcryptjs';
import pool from '@/lib/db';
import { ApiError } from '@/lib/api/response';
import { BCRYPT_ROUNDS, MIN_PASSWORD_LENGTH } from '@/lib/constants';
import { withTransaction } from '@/lib/db/transaction';
import { ROLES, ROLE_VALUES } from '@/lib/roles';

const USER_CREATE_RETURNING =
  'user_id, name, email, role, created_at';

export async function registerPatient(input) {
  const name = input?.name?.trim();
  const email = input?.email?.trim().toLowerCase();
  const password = input?.password;

  if (!name || !email || !password) {
    throw new ApiError('Nama, email, dan password wajib diisi.', 400);
  }

  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    throw new ApiError(
      `Password minimal ${MIN_PASSWORD_LENGTH} karakter.`,
      400
    );
  }

  const existing = await pool.query(
    'SELECT user_id FROM users WHERE LOWER(email) = $1',
    [email]
  );
  if (existing.rows.length > 0) {
    throw new ApiError('Email sudah digunakan oleh akun lain.', 409);
  }

  const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING ${USER_CREATE_RETURNING}`,
    [name, email, hashedPassword, ROLES.PASIEN]
  );

  return result.rows[0];
}

export async function listUsers() {
  const result = await pool.query(`
    SELECT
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
    ORDER BY u.created_at DESC, u.user_id DESC
  `);

  return result.rows;
}

export async function createUser(input) {
  const { name, email, password, role, poli_id, bio } = input;

  if (!name?.trim() || !email?.trim() || !password?.trim() || !role) {
    throw new ApiError('Nama, email, password, dan peran wajib diisi.', 400);
  }

  const trimmedPassword = password.trim();

  if (trimmedPassword.length < MIN_PASSWORD_LENGTH) {
    throw new ApiError(
      `Password minimal ${MIN_PASSWORD_LENGTH} karakter.`,
      400
    );
  }

  if (!ROLE_VALUES.includes(role)) {
    throw new ApiError('Peran tidak valid. Pilih: dokter atau pasien.', 400);
  }

  if (role === ROLES.ADMIN) {
    throw new ApiError(
      'Akun admin tidak dapat dibuat dari panel pengguna.',
      403
    );
  }

  if (role === ROLES.DOKTER && !poli_id) {
    throw new ApiError(
      'Poliklinik wajib dipilih untuk pengguna dengan peran Dokter.',
      400
    );
  }

  const hashedPassword = await bcrypt.hash(trimmedPassword, BCRYPT_ROUNDS);
  const newUser = await withTransaction(async (client) => {
    const userRes = await client.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING user_id, name, email, role, created_at`,
      [name.trim(), email.trim().toLowerCase(), hashedPassword, role]
    );

    const user = userRes.rows[0];

    if (role === ROLES.DOKTER) {
      await client.query(
        `INSERT INTO doctor_profiles (user_id, poli_id, bio)
         VALUES ($1, $2, $3)`,
        [user.user_id, Number(poli_id), bio?.trim() || null]
      );
    }

    return user;
  });

  return {
    message: 'Pengguna berhasil ditambahkan.',
    user: newUser,
  };
}

export async function updateUser(userId, input) {
  const { name, email, password, role, poli_id, bio } = input;

  if (!name?.trim() || !email?.trim() || !role) {
    throw new ApiError('Nama, email, dan peran wajib diisi.', 400);
  }

  if (!ROLE_VALUES.includes(role)) {
    throw new ApiError('Peran tidak valid.', 400);
  }

  if (role === ROLES.DOKTER && !poli_id) {
    throw new ApiError('Poliklinik wajib dipilih untuk peran Dokter.', 400);
  }

  const trimmedPassword = password?.trim() || '';

  if (trimmedPassword && trimmedPassword.length < MIN_PASSWORD_LENGTH) {
    throw new ApiError(
      `Password minimal ${MIN_PASSWORD_LENGTH} karakter.`,
      400
    );
  }

  const hashedPassword = trimmedPassword
    ? await bcrypt.hash(trimmedPassword, BCRYPT_ROUNDS)
    : null;

  const updatedUser = await withTransaction(async (client) => {
    const currentRes = await client.query(
      'SELECT role FROM users WHERE user_id = $1',
      [userId]
    );

    if (currentRes.rows.length === 0) {
      throw new ApiError('Pengguna tidak ditemukan.', 404);
    }

    const currentRole = currentRes.rows[0].role;

    if (currentRole === ROLES.ADMIN && role !== ROLES.ADMIN) {
      throw new ApiError(
        'Peran akun admin tidak dapat diubah dari panel pengguna.',
        403
      );
    }

    if (currentRole !== ROLES.ADMIN && role === ROLES.ADMIN) {
      throw new ApiError(
        'Akun tidak dapat diubah menjadi admin dari panel pengguna.',
        403
      );
    }

    const updateRes = await client.query(
      `UPDATE users
       SET name = $1,
           email = $2,
           role = $3,
           password = COALESCE($4, password),
           token_version = token_version + $6
       WHERE user_id = $5
       RETURNING user_id, name, email, role, created_at`,
      [
        name.trim(),
        email.trim().toLowerCase(),
        role,
        hashedPassword,
        userId,
        hashedPassword ? 1 : 0,
      ]
    );

    if (updateRes.rows.length === 0) {
      throw new ApiError('Pengguna tidak ditemukan.', 404);
    }

    if (role === ROLES.DOKTER) {
      await client.query(
        `INSERT INTO doctor_profiles (user_id, poli_id, bio)
         VALUES ($1, $2, $3)
         ON CONFLICT (user_id)
         DO UPDATE SET poli_id = EXCLUDED.poli_id, bio = EXCLUDED.bio`,
        [userId, Number(poli_id), bio?.trim() || null]
      );
    } else {
      await client.query('DELETE FROM doctor_profiles WHERE user_id = $1', [
        userId,
      ]);
    }

    return updateRes.rows[0];
  });

  return {
    message: 'Data pengguna berhasil diperbarui.',
    user: updatedUser,
  };
}

export async function deleteUser(currentUserId, userId) {
  if (Number(userId) === Number(currentUserId)) {
    throw new ApiError('Anda tidak dapat menghapus akun Anda sendiri.', 400);
  }

  const relationCheck = await pool.query(
    `SELECT COUNT(*)::int AS total
     FROM appointments a
     LEFT JOIN doctor_profiles dp ON a.doctor_id = dp.doctor_id
     WHERE a.patient_id = $1 OR dp.user_id = $1`,
    [userId]
  );

  if (relationCheck.rows[0].total > 0) {
    throw new ApiError(
      'Pengguna tidak dapat dihapus karena masih memiliki riwayat janji temu atau rekam medis yang tercatat di sistem.',
      400
    );
  }

  const deleteRes = await pool.query(
    'DELETE FROM users WHERE user_id = $1 RETURNING user_id, name',
    [userId]
  );

  if (deleteRes.rows.length === 0) {
    throw new ApiError('Pengguna tidak ditemukan.', 404);
  }

  return {
    message: `Pengguna "${deleteRes.rows[0].name}" berhasil dihapus.`,
  };
}

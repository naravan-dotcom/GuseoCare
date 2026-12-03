import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import pool from '@/lib/db';
import { ROLES } from '@/lib/roles';
import { apiRoute, assertRequiredFields, ApiError } from '@/lib/api/response';

export const POST = apiRoute(async (request) => {
  const { name, email, password } = await request.json();
  assertRequiredFields(
    { name, email, password },
    'Nama, email, dan password wajib diisi.'
  );

  const existing = await pool.query(
    'SELECT user_id FROM users WHERE email = $1',
    [email]
  );
  if (existing.rows.length > 0) {
    throw new ApiError('Email sudah digunakan oleh akun lain.', 409);
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING user_id, name, email, role`,
    [name, email, hashedPassword, ROLES.PASIEN]
  );

  return NextResponse.json(
    { message: 'Registrasi berhasil! Silakan login.', user: result.rows[0] },
    { status: 201 }
  );
});

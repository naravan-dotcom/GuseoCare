import pool from '@/lib/db';
import { ApiError } from '@/lib/api/response';
import { listPolis } from '@/lib/repositories/polis';

export { listPolis };

export async function createPoli(input) {
  const { name, description, desc } = input;
  const poliDesc = (description ?? desc)?.trim() || null;

  if (!name?.trim()) {
    throw new ApiError('Nama poliklinik wajib diisi.', 400);
  }

  const result = await pool.query(
    `INSERT INTO polis (name, "desc")
     VALUES ($1, $2)
     RETURNING poli_id, name, "desc", "desc" AS description`,
    [name.trim(), poliDesc]
  );

  return {
    message: 'Poliklinik berhasil ditambahkan.',
    poli: result.rows[0],
  };
}

export async function updatePoli(poliId, input) {
  const { name, description, desc } = input || {};

  if (!name?.trim()) {
    throw new ApiError('Nama poliklinik wajib diisi.', 400);
  }

  const hasDesc = description !== undefined || desc !== undefined;
  const poliDesc = hasDesc
    ? String((description ?? desc) ?? '').trim() || null
    : null;

  const result = await pool.query(
    hasDesc
      ? `UPDATE polis
         SET name = $1, "desc" = $2
         WHERE poli_id = $3
         RETURNING poli_id, name, "desc", "desc" AS description`
      : `UPDATE polis
         SET name = $1
         WHERE poli_id = $2
         RETURNING poli_id, name, "desc", "desc" AS description`,
    hasDesc ? [name.trim(), poliDesc, poliId] : [name.trim(), poliId]
  );

  if (result.rows.length === 0) {
    throw new ApiError('Poliklinik tidak ditemukan.', 404);
  }

  return {
    message: 'Data poliklinik berhasil diperbarui.',
    poli: result.rows[0],
  };
}

export async function deletePoli(poliId) {
  const result = await pool.query(
    'DELETE FROM polis WHERE poli_id = $1 RETURNING poli_id, name',
    [poliId]
  );

  if (result.rows.length === 0) {
    throw new ApiError('Poliklinik tidak ditemukan.', 404);
  }

  return {
    message: `Poliklinik "${result.rows[0].name}" berhasil dihapus.`,
  };
}

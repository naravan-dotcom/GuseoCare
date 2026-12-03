import pool from '@/lib/db';
import { ApiError } from '@/lib/api/response';
import { MEDICINE_TYPES } from '@/lib/constants';
import { listMedicines } from '@/lib/repositories/medicines';

export { listMedicines };

export async function createMedicine(input) {
  const { name, desc, description, type, stock } = input;
  const medicineDesc = (description ?? desc)?.trim() || null;
  const numericStock = Number(stock);

  if (!name?.trim() || !MEDICINE_TYPES.includes(type)) {
    throw new ApiError(
      `Nama obat dan tipe (${MEDICINE_TYPES.join('/')}) wajib diisi.`,
      400
    );
  }

  if (!Number.isInteger(numericStock) || numericStock < 0) {
    throw new ApiError('Stok obat harus berupa angka bulat minimal 0.', 400);
  }

  const result = await pool.query(
    `INSERT INTO medicines (name, "desc", type, stock)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [name.trim(), medicineDesc, type, numericStock]
  );

  return {
    message: 'Obat berhasil ditambahkan.',
    medicine: result.rows[0],
  };
}

export async function updateMedicine(medId, input) {
  const { name, desc, description, type, stock } = input;
  const medicineDesc = (description ?? desc)?.trim() || null;
  const numericStock = stock === undefined ? null : Number(stock);

  if (name !== undefined && !name?.trim()) {
    throw new ApiError('Nama obat tidak boleh kosong.', 400);
  }

  if (type !== undefined && !MEDICINE_TYPES.includes(type)) {
    throw new ApiError(
      `Tipe obat harus salah satu dari: ${MEDICINE_TYPES.join('/')}.`,
      400
    );
  }

  if (
    numericStock !== null &&
    (!Number.isInteger(numericStock) || numericStock < 0)
  ) {
    throw new ApiError('Stok obat harus berupa angka bulat minimal 0.', 400);
  }

  const result = await pool.query(
    `UPDATE medicines
     SET name = COALESCE($1, name),
         "desc" = COALESCE($2, "desc"),
         type = COALESCE($3, type),
         stock = COALESCE($4, stock)
     WHERE med_id = $5
     RETURNING *`,
    [name?.trim() || null, medicineDesc, type || null, numericStock, medId]
  );

  if (result.rows.length === 0) {
    throw new ApiError('Obat tidak ditemukan.', 404);
  }

  return {
    message: 'Data obat berhasil diperbarui.',
    medicine: result.rows[0],
  };
}

export async function deleteMedicine(medId) {
  const result = await pool.query(
    'DELETE FROM medicines WHERE med_id = $1 RETURNING med_id, name',
    [medId]
  );

  if (result.rows.length === 0) {
    throw new ApiError('Data obat tidak ditemukan.', 404);
  }

  return {
    message: `Obat "${result.rows[0].name}" berhasil dihapus dari katalog.`,
  };
}

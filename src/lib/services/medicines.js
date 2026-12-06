import pool from '@/lib/db';
import { ApiError } from '@/lib/api/response';
import { MEDICINE_TYPES } from '@/lib/constants';
import { listMedicines } from '@/lib/repositories/medicines';

export { listMedicines };

const MEDICINE_RETURNING = 'med_id, name, "desc", type, stock';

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
     RETURNING ${MEDICINE_RETURNING}`,
    [name.trim(), medicineDesc, type, numericStock]
  );

  return {
    message: 'Obat berhasil ditambahkan.',
    medicine: result.rows[0],
  };
}

export async function updateMedicine(medId, input) {
  const { name, desc, description, type, stock } = input || {};

  const hasName = name !== undefined;
  const hasType = type !== undefined;
  const hasStock = stock !== undefined;
  const hasDesc = description !== undefined || desc !== undefined;

  if (hasName && !name?.trim()) {
    throw new ApiError('Nama obat tidak boleh kosong.', 400);
  }

  if (hasType && !MEDICINE_TYPES.includes(type)) {
    throw new ApiError(
      `Tipe obat harus salah satu dari: ${MEDICINE_TYPES.join('/')}.`,
      400
    );
  }

  let numericStock = null;
  if (hasStock) {
    numericStock = stock === null ? NaN : Number(stock);
    if (!Number.isInteger(numericStock) || numericStock < 0) {
      throw new ApiError('Stok obat harus berupa angka bulat minimal 0.', 400);
    }
  }

  const medicineDesc = hasDesc
    ? String((description ?? desc) ?? '').trim() || null
    : null;

  const updates = [];
  const values = [];
  let param = 1;

  if (hasName) {
    updates.push(`name = $${param++}`);
    values.push(name.trim());
  }
  if (hasDesc) {
    updates.push(`"desc" = $${param++}`);
    values.push(medicineDesc);
  }
  if (hasType) {
    updates.push(`type = $${param++}`);
    values.push(type);
  }
  if (hasStock) {
    updates.push(`stock = $${param++}`);
    values.push(numericStock);
  }

  if (updates.length === 0) {
    const current = await pool.query(
      `SELECT ${MEDICINE_RETURNING} FROM medicines WHERE med_id = $1`,
      [medId]
    );
    if (current.rows.length === 0) {
      throw new ApiError('Obat tidak ditemukan.', 404);
    }
    return { message: 'Data obat berhasil diperbarui.', medicine: current.rows[0] };
  }

  values.push(medId);
  const result = await pool.query(
    `UPDATE medicines
     SET ${updates.join(', ')}
     WHERE med_id = $${param}
     RETURNING ${MEDICINE_RETURNING}`,
    values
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

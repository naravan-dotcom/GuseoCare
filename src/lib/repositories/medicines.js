import pool from '@/lib/db';

export async function listMedicines() {
  const result = await pool.query(`
    SELECT med_id, name, "desc", type, stock
    FROM medicines
    ORDER BY name ASC
  `);
  return result.rows;
}

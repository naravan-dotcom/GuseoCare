import pool from '@/lib/db';

export async function listPolis(db = pool) {
  const result = await db.query(`
    SELECT poli_id, name, "desc", "desc" AS description
    FROM polis
    ORDER BY poli_id ASC
  `);
  return result.rows;
}

import pool from '@/lib/db';

export async function withTransaction(callback) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // rollback failure is intentionally ignored; the original error is more useful
    }
    throw error;
  } finally {
    client.release();
  }
}

export async function lockDoctorSchedule(client, doctorId) {
  await client.query('SELECT pg_advisory_xact_lock($1)', [Number(doctorId)]);
}

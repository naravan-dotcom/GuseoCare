import pool from '@/lib/db';

const DOCTORS_WITH_SCHEDULES_SQL = `
  SELECT
    dp.doctor_id,
    u.user_id,
    u.name,
    u.email,
    dp.bio,
    p.poli_id,
    p.name AS poli_name,
    COALESCE(
      JSON_AGG(
        JSON_BUILD_OBJECT(
          'sch_id', s.sch_id,
          'day', s.day,
          'start_time', s.start_time,
          'duration', s.duration
        ) ORDER BY s.sch_id ASC
      ) FILTER (WHERE s.sch_id IS NOT NULL),
      '[]'
    ) AS schedules
  FROM doctor_profiles dp
  JOIN users u ON dp.user_id = u.user_id
  JOIN polis p ON dp.poli_id = p.poli_id
  LEFT JOIN schedules s ON dp.doctor_id = s.doctor_id
  %WHERE%
  GROUP BY dp.doctor_id, u.user_id, p.poli_id
  ORDER BY dp.doctor_id ASC
`;

export async function listDoctorsWithSchedules(poliId) {
  const values = [];
  const whereClause = poliId ? 'WHERE dp.poli_id = $1' : '';

  if (poliId) values.push(poliId);

  const result = await pool.query(
    DOCTORS_WITH_SCHEDULES_SQL.replace('%WHERE%', whereClause),
    values
  );
  return result.rows;
}

export async function getDoctorIdByUserId(userId, db = pool) {
  const result = await db.query(
    'SELECT doctor_id FROM doctor_profiles WHERE user_id = $1',
    [userId]
  );
  return result.rows[0]?.doctor_id || null;
}

import pool from '@/lib/db';
import { ApiError } from '@/lib/api/response';
import { DEFAULT_SCHEDULE_DURATION } from '@/lib/constants';
import { validateScheduleInput } from '@/lib/domain/schedules';
import { formatTime } from '@/lib/format';
import { getDoctorIdByUserId } from '@/lib/repositories/doctors';
import { lockDoctorSchedule, withTransaction } from '@/lib/db/transaction';

async function getCurrentDoctorId(user) {
  const doctorId = await getDoctorIdByUserId(user.user_id);
  if (!doctorId) throw new ApiError('Profil dokter tidak ditemukan.', 404);
  return doctorId;
}

async function assertNoOverlap(client, doctorId, day, startTime, excludeId = null) {
  const overlapCheck = await client.query(
    `SELECT sch_id, start_time
     FROM schedules
     WHERE doctor_id = $1
       AND day = $2
       AND ($5::int IS NULL OR sch_id <> $5)
       AND EXTRACT(EPOCH FROM start_time) / 60 < EXTRACT(EPOCH FROM $3::time) / 60 + $4
       AND EXTRACT(EPOCH FROM start_time) / 60 + duration > EXTRACT(EPOCH FROM $3::time) / 60`,
    [doctorId, day, startTime, DEFAULT_SCHEDULE_DURATION, excludeId]
  );

  if (overlapCheck.rows.length > 0) {
    const conflictTime = formatTime(overlapCheck.rows[0].start_time);
    throw new ApiError(
      `Jadwal bentrok dengan slot praktik Anda pada hari ${day} pukul ${conflictTime} WITA. Pilih jam lain minimal berselisih ${DEFAULT_SCHEDULE_DURATION} menit.`,
      409
    );
  }
}

export async function listSchedulesForDoctor(user) {
  const doctorId = await getCurrentDoctorId(user);

  const result = await pool.query(
    `SELECT sch_id, doctor_id, day, start_time, duration
     FROM schedules
     WHERE doctor_id = $1
     ORDER BY
       array_position(ARRAY['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu']::text[], day),
       start_time ASC`,
    [doctorId]
  );

  return result.rows;
}

export async function createSchedule(user, input) {
  const doctorId = await getCurrentDoctorId(user);
  const scheduleInput = validateScheduleInput(input);

  if (scheduleInput.error) throw new ApiError(scheduleInput.error, 400);
  const { day, startTime } = scheduleInput.value;

  const schedule = await withTransaction(async (client) => {
    await lockDoctorSchedule(client, doctorId);

    await assertNoOverlap(client, doctorId, day, startTime);

    const insertRes = await client.query(
      `INSERT INTO schedules (doctor_id, day, start_time, duration)
       VALUES ($1, $2, $3, $4)
       RETURNING sch_id, doctor_id, day, start_time, duration`,
      [doctorId, day, startTime, DEFAULT_SCHEDULE_DURATION]
    );

    return insertRes.rows[0];
  });

  return {
    message: `Jadwal hari ${day} pukul ${formatTime(startTime)} WITA berhasil ditambahkan.`,
    schedule,
  };
}

export async function updateSchedule(user, scheduleId, input) {
  const doctorId = await getCurrentDoctorId(user);
  const scheduleInput = validateScheduleInput(input);

  if (scheduleInput.error) throw new ApiError(scheduleInput.error, 400);
  const { day, startTime } = scheduleInput.value;

  const schedule = await withTransaction(async (client) => {
    await lockDoctorSchedule(client, doctorId);

    await assertNoOverlap(client, doctorId, day, startTime, scheduleId);

    const updateRes = await client.query(
      `UPDATE schedules
       SET day = $1, start_time = $2, duration = $3
       WHERE sch_id = $4 AND doctor_id = $5
       RETURNING sch_id, doctor_id, day, start_time, duration`,
      [day, startTime, DEFAULT_SCHEDULE_DURATION, scheduleId, doctorId]
    );

    if (updateRes.rows.length === 0) {
      throw new ApiError('Jadwal tidak ditemukan atau bukan milik Anda.', 404);
    }

    return updateRes.rows[0];
  });

  return {
    message: 'Jadwal praktik berhasil diperbarui.',
    schedule,
  };
}

export async function deleteSchedule(user, scheduleId) {
  const doctorId = await getCurrentDoctorId(user);

  const deleteRes = await pool.query(
    `DELETE FROM schedules
     WHERE sch_id = $1 AND doctor_id = $2
     RETURNING sch_id, day, start_time`,
    [scheduleId, doctorId]
  );

  if (deleteRes.rows.length === 0) {
    throw new ApiError('Jadwal tidak ditemukan atau bukan milik Anda.', 404);
  }

  return {
    message: `Jadwal hari ${deleteRes.rows[0].day} pukul ${formatTime(deleteRes.rows[0].start_time)} WITA berhasil dihapus.`,
  };
}

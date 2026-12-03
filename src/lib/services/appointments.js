import pool from '@/lib/db';
import { ApiError } from '@/lib/api/response';
import { APPOINTMENT_STATUS } from '@/lib/constants';
import { canTransitionAppointment } from '@/lib/domain/appointments';
import { dateMatchesSchedule } from '@/lib/domain/schedules';
import { lockDoctorSchedule, withTransaction } from '@/lib/db/transaction';
import { getUserScope } from '@/lib/repositories/appointments';
import { ROLES } from '@/lib/roles';

export async function listAppointments(user) {
  const { whereClause, values } = getUserScope(user);

  const result = await pool.query(
    `SELECT
       a.apt_id,
       a.patient_id,
       p_user.name AS patient_name,
       p_user.email AS patient_email,
       a.doctor_id,
       d_user.name AS doctor_name,
       pl.name AS poli_name,
       a.sch_id,
       s.day,
       s.start_time,
       s.duration,
       a.booking_date,
       a.booking_date AS apt_date,
       a.complaint,
       a.status,
       a.rejection_reason,
       a.rejection_reason AS reject_reason,
       a.created_at
     FROM appointments a
     JOIN users p_user ON a.patient_id = p_user.user_id
     JOIN doctor_profiles dp ON a.doctor_id = dp.doctor_id
     JOIN users d_user ON dp.user_id = d_user.user_id
     JOIN polis pl ON dp.poli_id = pl.poli_id
     JOIN schedules s ON a.sch_id = s.sch_id
     ${whereClause}
     ORDER BY a.booking_date DESC, s.start_time ASC, a.apt_id DESC`,
    values
  );

  return result.rows;
}

export async function createAppointment(user, body) {
  const doctorId = body.doctor_id ?? body.doctorId;
  const scheduleId =
    body.sch_id ?? body.schedule_id ?? body.scheduleId ?? body.schId;
  const bookingDate =
    body.booking_date ?? body.apt_date ?? body.bookingDate ?? body.date;
  const complaint = (body.complaint ?? body.symptoms ?? '').trim();

  if (!doctorId || !scheduleId || !bookingDate || !complaint) {
    throw new ApiError(
      'Dokter, jadwal, tanggal booking, dan keluhan wajib diisi.',
      400
    );
  }

  const scheduleCheck = await pool.query(
    'SELECT sch_id, day FROM schedules WHERE sch_id = $1 AND doctor_id = $2',
    [scheduleId, doctorId]
  );
  const schedule = scheduleCheck.rows[0];

  if (!schedule) {
    throw new ApiError(
      'Jadwal tidak valid atau tidak sesuai dengan dokter yang dipilih.',
      400
    );
  }

  if (!dateMatchesSchedule(bookingDate, schedule)) {
    throw new ApiError(
      `Tanggal yang dipilih harus jatuh pada hari ${schedule.day}.`,
      400
    );
  }

  const appointment = await withTransaction(async (client) => {
    await lockDoctorSchedule(client, doctorId);

    const conflictCheck = await client.query(
      `SELECT apt_id
       FROM appointments
       WHERE doctor_id = $1
         AND sch_id = $2
         AND booking_date = $3
         AND status NOT IN ('rejected', 'cancelled')`,
      [doctorId, scheduleId, bookingDate]
    );

    if (conflictCheck.rows.length > 0) {
      throw new ApiError(
        'Slot jadwal pada tanggal tersebut sudah terisi. Silakan pilih jam atau tanggal lain.',
        409
      );
    }

    const insertRes = await client.query(
      `INSERT INTO appointments (patient_id, doctor_id, sch_id, booking_date, complaint, status)
       VALUES ($1, $2, $3, $4, $5, 'pending')
       RETURNING *`,
      [user.user_id, doctorId, scheduleId, bookingDate, complaint]
    );

    return insertRes.rows[0];
  });

  return {
    message: 'Janji temu berhasil dibuat dan menunggu konfirmasi.',
    appointment,
  };
}

async function getAppointment(aptId) {
  const result = await pool.query(
    `SELECT a.*, dp.user_id AS doctor_user_id
     FROM appointments a
     JOIN doctor_profiles dp ON a.doctor_id = dp.doctor_id
     WHERE a.apt_id = $1`,
    [aptId]
  );
  return result.rows[0] || null;
}

export async function updateAppointment(user, aptId, body) {
  const apt = await getAppointment(aptId);

  if (!apt) {
    throw new ApiError('Janji temu tidak ditemukan.', 404);
  }

  const newScheduleId = body.sch_id ?? body.schedule_id;
  const newBookingDate = body.booking_date ?? body.apt_date;

  if (!body.status && (newScheduleId || newBookingDate)) {
    if (
      user.role !== ROLES.PASIEN ||
      Number(apt.patient_id) !== Number(user.user_id)
    ) {
      throw new ApiError(
        'Anda tidak memiliki akses untuk mengubah jadwal janji temu ini.',
        403
      );
    }

    if (apt.status !== APPOINTMENT_STATUS.PENDING) {
      throw new ApiError(
        'Hanya janji temu berstatus Menunggu Konfirmasi yang dapat diubah jadwalnya.',
        400
      );
    }

    const targetScheduleId = Number(newScheduleId || apt.sch_id);
    const targetDate = newBookingDate || apt.booking_date;

    const scheduleCheck = await pool.query(
      'SELECT sch_id, day FROM schedules WHERE sch_id = $1 AND doctor_id = $2',
      [targetScheduleId, apt.doctor_id]
    );
    const targetSchedule = scheduleCheck.rows[0];

    if (!targetSchedule) {
      throw new ApiError('Slot jadwal tidak valid untuk dokter tersebut.', 400);
    }

    if (!dateMatchesSchedule(targetDate, targetSchedule)) {
      throw new ApiError(
        `Tanggal baru harus jatuh pada hari ${targetSchedule.day}.`,
        400
      );
    }

    const appointment = await withTransaction(async (client) => {
      await lockDoctorSchedule(client, apt.doctor_id);

      const conflictCheck = await client.query(
        `SELECT apt_id
         FROM appointments
         WHERE doctor_id = $1
           AND sch_id = $2
           AND booking_date = $3
           AND apt_id <> $4
           AND status NOT IN ('rejected', 'cancelled')`,
        [apt.doctor_id, targetScheduleId, targetDate, aptId]
      );

      if (conflictCheck.rows.length > 0) {
        throw new ApiError(
          'Slot jadwal pada tanggal baru tersebut sudah terisi pasien lain.',
          409
        );
      }

      const updateRes = await client.query(
        `UPDATE appointments
         SET sch_id = $1, booking_date = $2
         WHERE apt_id = $3
         RETURNING *`,
        [targetScheduleId, targetDate, aptId]
      );

      return updateRes.rows[0];
    });

    return {
      message: 'Jadwal janji temu berhasil diperbarui.',
      appointment,
    };
  }

  const status = body.status;
  const rejectionReason = (
    body.rejection_reason ??
    body.reject_reason ??
    ''
  ).trim();

  if (!Object.values(APPOINTMENT_STATUS).includes(status)) {
    throw new ApiError(
      'Status tidak valid. Gunakan: approved, rejected, cancelled, atau done.',
      400
    );
  }

  if (status === APPOINTMENT_STATUS.REJECTED && !rejectionReason) {
    throw new ApiError(
      'Alasan penolakan (rejection_reason) wajib diisi jika status rejected.',
      400
    );
  }

  if (user.role === ROLES.PASIEN) {
    if (
      Number(apt.patient_id) !== Number(user.user_id) ||
      status !== APPOINTMENT_STATUS.CANCELLED
    ) {
      throw new ApiError(
        'Pasien hanya dapat membatalkan janji temu miliknya sendiri.',
        403
      );
    }
  } else if (
    user.role === ROLES.DOKTER &&
    Number(apt.doctor_user_id) !== Number(user.user_id)
  ) {
    throw new ApiError(
      'Anda tidak memiliki akses ke janji temu dokter lain.',
      403
    );
  }

  if (!canTransitionAppointment(apt.status, status)) {
    throw new ApiError(
      `Status janji temu tidak dapat diubah dari ${apt.status} menjadi ${status}.`,
      400
    );
  }

  const updateRes = await pool.query(
    `UPDATE appointments
     SET status = $1,
         rejection_reason = $2
     WHERE apt_id = $3
     RETURNING *`,
    [
      status,
      status === APPOINTMENT_STATUS.REJECTED ? rejectionReason : null,
      aptId,
    ]
  );

  return {
    message: `Status janji temu berhasil diubah menjadi ${status}.`,
    appointment: updateRes.rows[0],
  };
}

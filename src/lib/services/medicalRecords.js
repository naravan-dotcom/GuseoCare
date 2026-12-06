import pool from '@/lib/db';
import { ApiError } from '@/lib/api/response';
import { APPOINTMENT_STATUS, PRESCRIPTION_STATUS } from '@/lib/constants';
import { withTransaction } from '@/lib/db/transaction';
import { getUserScope } from '@/lib/repositories/appointments';

const MEDICAL_RECORD_RETURNING =
  'mr_id, apt_id, diagnosis, action, notes, created_at';
const PRESCRIPTION_RETURNING = 'prs_id, mr_id, status, created_at';

export async function listMedicalRecords(user) {
  const { whereClause, values } = getUserScope(user);

  const result = await pool.query(
    `SELECT
       mr.mr_id,
       mr.apt_id,
       a.booking_date,
       a.complaint,
       p_user.name AS patient_name,
       d_user.name AS doctor_name,
       pl.name AS poli_name,
       mr.diagnosis,
       mr.action,
       mr.notes,
       mr.created_at,
       pr.prs_id,
       pr.status AS prescription_status,
       COALESCE(
         JSON_AGG(
           JSON_BUILD_OBJECT(
             'prsi_id', pi.prsi_id,
             'med_id', pi.med_id,
             'medicine_name', m.name,
             'medicine_type', m.type,
             'quantity', pi.quantity
           ) ORDER BY pi.prsi_id ASC
         ) FILTER (WHERE pi.prsi_id IS NOT NULL),
         '[]'
       ) AS prescription_items
     FROM medical_records mr
     JOIN appointments a ON mr.apt_id = a.apt_id
     JOIN users p_user ON a.patient_id = p_user.user_id
     JOIN doctor_profiles dp ON a.doctor_id = dp.doctor_id
     JOIN users d_user ON dp.user_id = d_user.user_id
     JOIN polis pl ON dp.poli_id = pl.poli_id
     LEFT JOIN prescriptions pr ON mr.mr_id = pr.mr_id
     LEFT JOIN prescription_items pi ON pr.prs_id = pi.prs_id
     LEFT JOIN medicines m ON pi.med_id = m.med_id
     ${whereClause}
     GROUP BY mr.mr_id, a.apt_id, p_user.user_id, d_user.user_id, pl.poli_id, pr.prs_id
     ORDER BY mr.created_at DESC, mr.mr_id DESC`,
    values
  );

  return result.rows;
}

export async function createMedicalRecord(user, input) {
  const { apt_id, diagnosis, action, notes, items } = input;

  if (!apt_id || !diagnosis?.trim() || !action?.trim()) {
    throw new ApiError(
      'ID janji temu, diagnosis, dan tindakan wajib diisi.',
      400
    );
  }

  const prescriptionItems = Array.isArray(items) ? items : [];
  const normalizedItems = prescriptionItems.map((item) => ({
    med_id: Number(item.med_id),
    quantity: Number(item.quantity),
  }));

  if (
    normalizedItems.some(
      (item) =>
        !item.med_id || !Number.isInteger(item.quantity) || item.quantity <= 0
    )
  ) {
    throw new ApiError(
      'Setiap item obat wajib memiliki med_id dan quantity > 0.',
      400
    );
  }

  const result = await withTransaction(async (client) => {
    const aptRes = await client.query(
      `SELECT a.apt_id, a.status, dp.user_id AS doctor_user_id
       FROM appointments a
       JOIN doctor_profiles dp ON a.doctor_id = dp.doctor_id
       WHERE a.apt_id = $1`,
      [apt_id]
    );
    const appointment = aptRes.rows[0];

    if (!appointment) {
      throw new ApiError('Janji temu tidak ditemukan.', 404);
    }

    if (Number(appointment.doctor_user_id) !== Number(user.user_id)) {
      throw new ApiError(
        'Anda tidak berwenang memeriksa pasien dari dokter lain.',
        403
      );
    }

    if (appointment.status !== APPOINTMENT_STATUS.APPROVED) {
      throw new ApiError(
        `Janji temu harus berstatus approved terlebih dahulu (status saat ini: ${appointment.status}).`,
        400
      );
    }

    const mrRes = await client.query(
      `INSERT INTO medical_records (apt_id, diagnosis, action, notes)
       VALUES ($1, $2, $3, $4)
       RETURNING ${MEDICAL_RECORD_RETURNING}`,
      [apt_id, diagnosis.trim(), action.trim(), notes?.trim() || null]
    );
    const medicalRecord = mrRes.rows[0];

    let prescription = null;
    if (normalizedItems.length > 0) {
      const prsRes = await client.query(
        `INSERT INTO prescriptions (mr_id, status)
         VALUES ($1, $2)
         RETURNING ${PRESCRIPTION_RETURNING}`,
        [medicalRecord.mr_id, PRESCRIPTION_STATUS.WAITING]
      );
      prescription = prsRes.rows[0];

      for (const item of normalizedItems) {
        await client.query(
          `INSERT INTO prescription_items (prs_id, med_id, quantity)
           VALUES ($1, $2, $3)`,
          [prescription.prs_id, item.med_id, item.quantity]
        );
      }
    }

    await client.query(
      'UPDATE appointments SET status = $1 WHERE apt_id = $2',
      [APPOINTMENT_STATUS.DONE, apt_id]
    );

    return { medicalRecord, prescription };
  });

  return {
    message: 'Rekam medis dan resep berhasil disimpan.',
    medical_record: result.medicalRecord,
    prescription: result.prescription,
  };
}

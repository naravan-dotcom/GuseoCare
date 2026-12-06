import pool from '@/lib/db';
import { ApiError } from '@/lib/api/response';
import { PRESCRIPTION_STATUS } from '@/lib/constants';
import { withTransaction } from '@/lib/db/transaction';
import { getUserScope } from '@/lib/repositories/appointments';

const PRESCRIPTION_COLUMNS = 'prs_id, mr_id, status, created_at';

export async function listPrescriptions(user) {
  const { whereClause, values } = getUserScope(user);

  const result = await pool.query(
    `SELECT
       pr.prs_id,
       pr.mr_id,
       pr.status,
       pr.created_at,
       p_user.name AS patient_name,
       d_user.name AS doctor_name,
       mr.diagnosis,
       COALESCE(
         JSON_AGG(
           JSON_BUILD_OBJECT(
             'prsi_id', pi.prsi_id,
             'med_id', pi.med_id,
             'medicine_name', m.name,
             'medicine_type', m.type,
             'current_stock', m.stock,
             'quantity', pi.quantity
           ) ORDER BY pi.prsi_id ASC
         ) FILTER (WHERE pi.prsi_id IS NOT NULL),
         '[]'
       ) AS items
     FROM prescriptions pr
     JOIN medical_records mr ON pr.mr_id = mr.mr_id
     JOIN appointments a ON mr.apt_id = a.apt_id
     JOIN users p_user ON a.patient_id = p_user.user_id
     JOIN doctor_profiles dp ON a.doctor_id = dp.doctor_id
     JOIN users d_user ON dp.user_id = d_user.user_id
     LEFT JOIN prescription_items pi ON pr.prs_id = pi.prs_id
     LEFT JOIN medicines m ON pi.med_id = m.med_id
     ${whereClause}
     GROUP BY pr.prs_id, p_user.user_id, d_user.user_id, mr.mr_id
     ORDER BY pr.created_at DESC, pr.prs_id DESC`,
    values
  );

  return result.rows;
}

export async function updatePrescriptionStatus(prsId, status) {
  if (![PRESCRIPTION_STATUS.READY, PRESCRIPTION_STATUS.TAKEN].includes(status)) {
    throw new ApiError(
      'Status resep tidak valid. Gunakan: siap diambil atau sudah diambil.',
      400
    );
  }

  const prescription = await withTransaction(async (client) => {
    const prsRes = await client.query(
      `SELECT ${PRESCRIPTION_COLUMNS} FROM prescriptions WHERE prs_id = $1 FOR UPDATE`,
      [prsId]
    );
    const current = prsRes.rows[0];

    if (!current) {
      throw new ApiError('Resep tidak ditemukan.', 404);
    }

    if (current.status === status) {
      return current;
    }

    if (current.status === PRESCRIPTION_STATUS.WAITING) {
      if (status === PRESCRIPTION_STATUS.TAKEN) {
        throw new ApiError(
          'Resep harus diproses menjadi "siap diambil" terlebih dahulu sebelum diambil pasien.',
          400
        );
      }

      const itemsRes = await client.query(
        `SELECT pi.med_id, pi.quantity, m.name, m.stock
         FROM prescription_items pi
         JOIN medicines m ON pi.med_id = m.med_id
         WHERE pi.prs_id = $1
         FOR UPDATE OF m`,
        [prsId]
      );

      for (const item of itemsRes.rows) {
        if (item.stock < item.quantity) {
          throw new ApiError(
            `Stok obat "${item.name}" tidak mencukupi (tersedia: ${item.stock}, dibutuhkan: ${item.quantity}).`,
            400
          );
        }

        await client.query(
          'UPDATE medicines SET stock = stock - $1 WHERE med_id = $2',
          [item.quantity, item.med_id]
        );
      }
    } else if (
      current.status !== PRESCRIPTION_STATUS.READY ||
      status !== PRESCRIPTION_STATUS.TAKEN
    ) {
      throw new ApiError(
        `Resep berstatus "${current.status}" tidak dapat diubah menjadi "${status}".`,
        400
      );
    }

    const updateRes = await client.query(
      `UPDATE prescriptions SET status = $1 WHERE prs_id = $2 RETURNING ${PRESCRIPTION_COLUMNS}`,
      [status, prsId]
    );

    return updateRes.rows[0];
  });

  return {
    message: `Status resep berhasil diperbarui menjadi "${status}".`,
    prescription,
  };
}

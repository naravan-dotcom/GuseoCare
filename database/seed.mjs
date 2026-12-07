import pg from 'pg';
import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'node:url';

const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const DAY_INDEX = {
  Minggu: 0,
  Senin: 1,
  Selasa: 2,
  Rabu: 3,
  Kamis: 4,
  Jumat: 5,
  Sabtu: 6,
};

// Pola jadwal praktik agar data demo terlihat bervariasi.
const SCHEDULE_PATTERNS = [
  [
    ['Senin', '09:00:00'],
    ['Senin', '09:30:00'],
    ['Rabu', '10:00:00'],
    ['Jumat', '13:00:00'],
  ],
  [
    ['Selasa', '08:00:00'],
    ['Selasa', '08:30:00'],
    ['Kamis', '11:00:00'],
    ['Sabtu', '09:00:00'],
  ],
];

const DEMO_APPOINTMENTS = [
  {
    key: 'pending-bedah',
    patient: 'cecep@guseocare.id',
    doctor: 'bambang@guseocare.id',
    day: 'Senin',
    time: '09:00:00',
    weekOffset: 0,
    status: 'pending',
    complaint: 'Nyeri pada perut bagian kanan bawah sejak dua hari lalu.',
  },
  {
    key: 'approved-bedah',
    patient: 'ucok@guseocare.id',
    doctor: 'bambang@guseocare.id',
    day: 'Senin',
    time: '09:30:00',
    weekOffset: 0,
    status: 'approved',
    complaint: 'Kontrol pasca operasi benjolan di lengan kanan.',
  },
  {
    key: 'pending-dalam',
    patient: 'rina@guseocare.id',
    doctor: 'mamang@guseocare.id',
    day: 'Senin',
    time: '09:00:00',
    weekOffset: 0,
    status: 'pending',
    complaint: 'Demam naik-turun dan badan terasa lemas sejak tiga hari.',
  },
  {
    key: 'cancelled-umum',
    patient: 'jaka@guseocare.id',
    doctor: 'budi@guseocare.id',
    day: 'Jumat',
    time: '13:00:00',
    weekOffset: 0,
    status: 'cancelled',
    complaint: 'Pemeriksaan kesehatan berkala untuk keperluan kerja.',
  },
  {
    key: 'done-gastritis',
    patient: 'cecep@guseocare.id',
    doctor: 'mamang@guseocare.id',
    day: 'Rabu',
    time: '10:00:00',
    weekOffset: -2,
    status: 'done',
    complaint: 'Nyeri ulu hati dan mual setelah makan.',
    record: {
      diagnosis: 'Gastritis akut',
      action: 'Pemeriksaan fisik dan terapi simtomatik',
      notes:
        'Hindari makanan pedas dan asam. Makan dalam porsi kecil tetapi sering. Kontrol kembali bila keluhan menetap.',
    },
    prescription: {
      status: 'sudah diambil',
      items: [['Omeprazole 20mg', 10]],
    },
  },
  {
    key: 'done-ispa',
    patient: 'jaka@guseocare.id',
    doctor: 'budi@guseocare.id',
    day: 'Jumat',
    time: '13:00:00',
    weekOffset: -3,
    status: 'done',
    complaint: 'Batuk berdahak dan pilek sejak seminggu terakhir.',
    record: {
      diagnosis: 'Infeksi saluran pernapasan akut (ISPA)',
      action: 'Pemeriksaan fisik dan edukasi tata laksana di rumah',
      notes:
        'Istirahat cukup, perbanyak minum air putih, dan gunakan masker saat beraktivitas.',
    },
    prescription: {
      status: 'siap diambil',
      items: [
        ['Paracetamol 500mg', 10],
        ['Vitamin C 500mg', 5],
      ],
    },
  },
  {
    key: 'done-hipertensi',
    patient: 'ucok@guseocare.id',
    doctor: 'dedi@guseocare.id',
    day: 'Selasa',
    time: '08:00:00',
    weekOffset: -5,
    status: 'done',
    complaint: 'Pusing dan tengkuk terasa kaku.',
    record: {
      diagnosis: 'Hipertensi stadium 1',
      action: 'Pemeriksaan tekanan darah dan konsultasi gaya hidup',
      notes:
        'Batasi konsumsi garam, rutin berolahraga, dan lakukan pemantauan tekanan darah mandiri.',
    },
  },
  {
    key: 'done-nyeri-sendi',
    patient: 'rina@guseocare.id',
    doctor: 'budi@guseocare.id',
    day: 'Jumat',
    time: '13:00:00',
    weekOffset: -1,
    status: 'done',
    complaint: 'Nyeri sendi lutut saat berjalan naik tangga.',
    record: {
      diagnosis: 'Osteoartritis lutut ringan',
      action: 'Pemeriksaan fisik sendi dan edukasi latihan gerak',
      notes:
        'Kurangi aktivitas yang membebani lutut dan lakukan penguatan otot paha secara bertahap.',
    },
    prescription: {
      status: 'menunggu diproses',
      items: [['Vitamin C 500mg', 10]],
    },
  },
  {
    key: 'rejected-bedah',
    patient: 'rina@guseocare.id',
    doctor: 'bambang@guseocare.id',
    day: 'Senin',
    time: '09:00:00',
    weekOffset: -4,
    status: 'rejected',
    complaint: 'Konsultasi luka bekas operasi yang belum mengering.',
    rejectionReason:
      'Dokter sedang cuti pada tanggal tersebut. Silakan pilih jadwal lain.',
  },
  {
    key: 'approved-dalam',
    patient: 'jaka@guseocare.id',
    doctor: 'dedi@guseocare.id',
    day: 'Kamis',
    time: '11:00:00',
    weekOffset: 1,
    status: 'approved',
    complaint: 'Kontrol gula darah dan konsultasi pola makan.',
  },
  {
    key: 'pending-umum',
    patient: 'cecep@guseocare.id',
    doctor: 'budi@guseocare.id',
    day: 'Jumat',
    time: '13:00:00',
    weekOffset: 1,
    status: 'pending',
    complaint: 'Sakit kepala berulang sejak seminggu terakhir.',
  },
];

function toISODate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Mengembalikan tanggal terdekat yang jatuh pada hari tertentu.
// Offset negatif berarti minggu-minggu sebelumnya.
function dateForDay(dayName, weekOffset = 0) {
  const today = new Date();
  today.setHours(12, 0, 0, 0);

  const targetDay = DAY_INDEX[dayName];
  const diff = (targetDay - today.getDay() + 7) % 7 + weekOffset * 7;

  const result = new Date(today);
  result.setDate(today.getDate() + diff);
  return toISODate(result);
}

async function getUserId(email) {
  const result = await pool.query(
    'SELECT user_id FROM users WHERE email = $1',
    [email]
  );

  if (!result.rows[0]) {
    throw new Error(`Pengguna dengan email ${email} tidak ditemukan.`);
  }

  return result.rows[0].user_id;
}

async function getDoctorId(email) {
  const result = await pool.query(
    `SELECT dp.doctor_id
     FROM doctor_profiles dp
     JOIN users u ON dp.user_id = u.user_id
     WHERE u.email = $1`,
    [email]
  );

  if (!result.rows[0]) {
    throw new Error(`Profil dokter untuk ${email} tidak ditemukan.`);
  }

  return result.rows[0].doctor_id;
}

async function getScheduleId(doctorId, day, startTime) {
  const result = await pool.query(
    `SELECT sch_id FROM schedules
     WHERE doctor_id = $1 AND day = $2 AND start_time = $3`,
    [doctorId, day, startTime]
  );

  if (!result.rows[0]) {
    throw new Error(
      `Jadwal ${day} ${startTime} untuk dokter ${doctorId} tidak ditemukan.`
    );
  }

  return result.rows[0].sch_id;
}

async function getMedicineId(name) {
  const result = await pool.query(
    'SELECT med_id FROM medicines WHERE name = $1',
    [name]
  );

  if (!result.rows[0]) {
    throw new Error(`Obat "${name}" tidak ditemukan.`);
  }

  return result.rows[0].med_id;
}

async function insertDemoAppointment(appointment) {
  const patientId = await getUserId(appointment.patient);
  const doctorId = await getDoctorId(appointment.doctor);
  const scheduleId = await getScheduleId(
    doctorId,
    appointment.day,
    appointment.time
  );

  // Idempotensi: cocokkan berdasarkan pasien + dokter + keluhan agar seed
  // dapat dijalankan berkali-kali tanpa menggandakan data.
  const existing = await pool.query(
    `SELECT apt_id FROM appointments
     WHERE patient_id = $1 AND doctor_id = $2 AND complaint = $3
     LIMIT 1`,
    [patientId, doctorId, appointment.complaint]
  );

  if (existing.rows[0]) {
    return existing.rows[0].apt_id;
  }

  const bookingDate = dateForDay(appointment.day, appointment.weekOffset);

  const inserted = await pool.query(
    `INSERT INTO appointments
       (patient_id, doctor_id, sch_id, booking_date, complaint, status, rejection_reason)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING apt_id`,
    [
      patientId,
      doctorId,
      scheduleId,
      bookingDate,
      appointment.complaint,
      appointment.status,
      appointment.rejectionReason ?? null,
    ]
  );

  return inserted.rows[0].apt_id;
}

async function insertMedicalRecord(aptId, record) {
  const inserted = await pool.query(
    `INSERT INTO medical_records (apt_id, diagnosis, action, notes)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (apt_id) DO NOTHING
     RETURNING mr_id`,
    [aptId, record.diagnosis, record.action, record.notes]
  );

  if (inserted.rows[0]) {
    return inserted.rows[0].mr_id;
  }

  const existing = await pool.query(
    'SELECT mr_id FROM medical_records WHERE apt_id = $1',
    [aptId]
  );

  return existing.rows[0]?.mr_id;
}

async function insertPrescription(mrId, prescription) {
  if (!mrId || !prescription) return;

  const inserted = await pool.query(
    `INSERT INTO prescriptions (mr_id, status)
     VALUES ($1, $2)
     ON CONFLICT (mr_id) DO NOTHING
     RETURNING prs_id`,
    [mrId, prescription.status]
  );

  let prsId = inserted.rows[0]?.prs_id;

  if (!prsId) {
    const existing = await pool.query(
      'SELECT prs_id FROM prescriptions WHERE mr_id = $1',
      [mrId]
    );
    prsId = existing.rows[0]?.prs_id;
  }

  if (!prsId) return;

  const itemCount = await pool.query(
    'SELECT COUNT(*) FROM prescription_items WHERE prs_id = $1',
    [prsId]
  );

  if (Number(itemCount.rows[0].count) > 0) return;

  for (const [medicineName, quantity] of prescription.items) {
    const medId = await getMedicineId(medicineName);
    await pool.query(
      `INSERT INTO prescription_items (prs_id, med_id, quantity)
       VALUES ($1, $2, $3)`,
      [prsId, medId, quantity]
    );
  }
}

export async function seed() {
  try {
    console.log('Memulai seeding database GuseoCare...');

    const adminPassword = await bcrypt.hash('admin123', 10);
    const doctorPassword = await bcrypt.hash('dokter123', 10);
    const patientPassword = await bcrypt.hash('pasien123', 10);

    // 1. Poliklinik
    await pool.query(`
      INSERT INTO polis (name, "desc")
      VALUES
        ('Poli Bedah Umum', 'Layanan konsultasi dan tindakan bedah umum, bedah saraf, serta bedah toraks kardiovaskular.'),
        ('Poli Penyakit Dalam', 'Penanganan keluhan organ dalam, terapi intensif, dan gangguan metabolik.'),
        ('Poli Umum', 'Pemeriksaan kesehatan dasar, layanan emergensi, dan rujukan spesialis.')
      ON CONFLICT (name) DO NOTHING;
    `);

    // 2. Admin
    await pool.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ('Agus Ketapel', 'agus@guseocare.id', $1, 'admin')
       ON CONFLICT (email) DO NOTHING;`,
      [adminPassword]
    );

    // 3. Pasien
    const patients = [
      { name: 'Cecep Gorbachev', email: 'cecep@guseocare.id' },
      { name: 'Ucok Gondrong', email: 'ucok@guseocare.id' },
      { name: 'Rina Gagal Move On', email: 'rina@guseocare.id' },
      { name: 'Jaka Sembung', email: 'jaka@guseocare.id' },
    ];

    for (const patient of patients) {
      await pool.query(
        `INSERT INTO users (name, email, password, role)
         VALUES ($1, $2, $3, 'pasien')
         ON CONFLICT (email) DO NOTHING;`,
        [patient.name, patient.email, patientPassword]
      );
    }

    // 4. Dokter
    const doctors = [
      {
        name: 'dr. Bambang Karbu, Sp.B, Sp.BTKV',
        email: 'bambang@guseocare.id',
        poli: 'Poli Bedah Umum',
        bio: 'Dokter Bedah Lepas (Freelance), Spesialis Bedah Umum & Toraks Kardiovaskular.',
      },
      {
        name: 'Prof. dr. Ucup Surucup, Sp.B',
        email: 'ucup@guseocare.id',
        poli: 'Poli Bedah Umum',
        bio: 'Profesor & Dokter Spesialis Bedah Umum Universitas Guseo.',
      },
      {
        name: 'Prof. dr. Odeng Mbolang, Sp.BS',
        email: 'odeng@guseocare.id',
        poli: 'Poli Bedah Umum',
        bio: 'Profesor & Dokter Spesialis Bedah Saraf dan Bedah Umum.',
      },
      {
        name: 'dr. Asep Knalpot, Sp.B',
        email: 'asep@guseocare.id',
        poli: 'Poli Bedah Umum',
        bio: 'Dokter Bedah Senior & Pendiri Korps Medis White Wings.',
      },
      {
        name: 'Prof. dr. Mamang Racing, Sp.PD',
        email: 'mamang@guseocare.id',
        poli: 'Poli Penyakit Dalam',
        bio: 'Profesor & Dokter Spesialis Penyakit Dalam dan Terapi Intensif.',
      },
      {
        name: 'Prof. dr. Dedi Rumah, Sp.PD',
        email: 'dedi@guseocare.id',
        poli: 'Poli Penyakit Dalam',
        bio: 'Profesor & Dokter Spesialis Penyakit Dalam Konsultan.',
      },
      {
        name: 'dr. Jajang Ngawi, Sp.PD',
        email: 'jajang@guseocare.id',
        poli: 'Poli Penyakit Dalam',
        bio: 'Dokter Spesialis Penyakit Dalam & Gangguan Metabolik.',
      },
      {
        name: 'dr. Siti Jomblo, Sp.PD',
        email: 'siti@guseocare.id',
        poli: 'Poli Penyakit Dalam',
        bio: 'Dokter Spesialis Penyakit Dalam RS Universitas Guseo.',
      },
      {
        name: 'dr. Budi Petir',
        email: 'budi@guseocare.id',
        poli: 'Poli Umum',
        bio: 'Direktur Rumah Sakit Universitas Guseo (Cabang Seonam) & Dokter Konsultan.',
      },
      {
        name: 'Prof. dr. Joko Sandi',
        email: 'joko@guseocare.id',
        poli: 'Poli Umum',
        bio: 'Profesor & Kepala Departemen Layanan Umum dan Emergensi.',
      },
      {
        name: 'dr. Ujang Kopling',
        email: 'ujang@guseocare.id',
        poli: 'Poli Umum',
        bio: 'Dokter Residen & Pemeriksaan Kesehatan Umum.',
      },
    ];

    for (const doctor of doctors) {
      await pool.query(
        `INSERT INTO users (name, email, password, role)
         VALUES ($1, $2, $3, 'dokter')
         ON CONFLICT (email) DO NOTHING;`,
        [doctor.name, doctor.email, doctorPassword]
      );

      const userRes = await pool.query(
        'SELECT user_id FROM users WHERE email = $1',
        [doctor.email]
      );
      const poliRes = await pool.query(
        'SELECT poli_id FROM polis WHERE name = $1',
        [doctor.poli]
      );

      if (userRes.rows[0] && poliRes.rows[0]) {
        await pool.query(
          `INSERT INTO doctor_profiles (user_id, poli_id, bio)
           VALUES ($1, $2, $3)
           ON CONFLICT (user_id) DO NOTHING;`,
          [userRes.rows[0].user_id, poliRes.rows[0].poli_id, doctor.bio]
        );
      }
    }

    // 5. Jadwal praktik: dua pola bergantian, 30 menit per slot.
    const doctorProfiles = await pool.query(
      `SELECT dp.doctor_id, u.email
       FROM doctor_profiles dp
       JOIN users u ON dp.user_id = u.user_id
       ORDER BY dp.doctor_id ASC`
    );

    for (let index = 0; index < doctorProfiles.rows.length; index += 1) {
      const doctor = doctorProfiles.rows[index];
      const pattern = SCHEDULE_PATTERNS[index % SCHEDULE_PATTERNS.length];

      for (const [day, startTime] of pattern) {
        await pool.query(
          `INSERT INTO schedules (doctor_id, day, start_time, duration)
           VALUES ($1, $2, $3, 30)
           ON CONFLICT (doctor_id, day, start_time) DO NOTHING;`,
          [doctor.doctor_id, day, startTime]
        );
      }
    }

    // 6. Master obat farmasi.
    const medicines = [
      {
        name: 'Paracetamol 500mg',
        type: 'biasa',
        stock: 100,
        desc: 'Analgesik dan antipiretik untuk meredakan demam serta nyeri ringan.',
      },
      {
        name: 'Amoxicillin 500mg',
        type: 'keras',
        stock: 50,
        desc: 'Antibiotik golongan penisilin untuk infeksi bakteri.',
      },
      {
        name: 'Omeprazole 20mg',
        type: 'keras',
        stock: 40,
        desc: 'Penghambat pompa proton untuk gangguan lambung.',
      },
      {
        name: 'Vitamin C 500mg',
        type: 'biasa',
        stock: 150,
        desc: 'Suplemen vitamin C untuk membantu menjaga daya tahan tubuh.',
      },
      {
        name: 'Ibuprofen 400mg',
        type: 'biasa',
        stock: 80,
        desc: 'Obat antiinflamasi nonsteroid untuk nyeri dan peradangan.',
      },
      {
        name: 'Cetirizine 10mg',
        type: 'biasa',
        stock: 60,
        desc: 'Antihistamin untuk meredakan gejala alergi.',
      },
    ];

    for (const medicine of medicines) {
      const existing = await pool.query(
        'SELECT med_id FROM medicines WHERE name = $1',
        [medicine.name]
      );

      if (!existing.rows[0]) {
        await pool.query(
          `INSERT INTO medicines (name, "desc", type, stock)
           VALUES ($1, $2, $3, $4)`,
          [medicine.name, medicine.desc, medicine.type, medicine.stock]
        );
      }
    }

    // 7. Janji temu demo dengan beragam status.
    const appointmentIds = {};

    for (const appointment of DEMO_APPOINTMENTS) {
      appointmentIds[appointment.key] = await insertDemoAppointment(
        appointment
      );
    }

    // 8. Rekam medis & resep untuk janji temu berstatus selesai.
    for (const appointment of DEMO_APPOINTMENTS) {
      if (!appointment.record) continue;

      const mrId = await insertMedicalRecord(
        appointmentIds[appointment.key],
        appointment.record
      );
      await insertPrescription(mrId, appointment.prescription);
    }

    const counts = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM users) AS users,
        (SELECT COUNT(*) FROM schedules) AS schedules,
        (SELECT COUNT(*) FROM appointments) AS appointments,
        (SELECT COUNT(*) FROM medical_records) AS records,
        (SELECT COUNT(*) FROM prescriptions) AS prescriptions,
        (SELECT COUNT(*) FROM medicines) AS medicines
    `);
    const total = counts.rows[0];

    console.log(
      `Seeding GuseoCare selesai! ${total.users} pengguna, ` +
        `${total.schedules} jadwal, ${total.appointments} janji temu, ` +
        `${total.records} rekam medis, ${total.prescriptions} resep, ` +
        `${total.medicines} obat siap digunakan.`
    );
    console.log(
      'Akun demo: admin admin123 | dokter dokter123 | pasien pasien123'
    );
  } catch (error) {
    console.error('Gagal melakukan seeding:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

const isDirectRun =
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  seed().catch(() => {
    process.exitCode = 1;
  });
}

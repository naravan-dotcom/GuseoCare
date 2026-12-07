import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { seed } from './seed.mjs';

const { Pool } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Perintah ini dipakai untuk menyiapkan database dari nol:
//   1. Membuat seluruh tabel jika belum ada.
//   2. Mengisi data demo (akun, jadwal, janji temu, rekam medis, resep, obat).
// Aman dijalankan berulang; data yang sudah ada tidak digandakan.
async function setup() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  try {
    const existing = await pool.query(
      "SELECT to_regclass('public.users') AS table_name"
    );

    if (!existing.rows[0].table_name) {
      const schemaPath = path.join(__dirname, 'schema.sql');
      const schema = await fs.readFile(schemaPath, 'utf8');

      console.log('Tabel belum ada, membuat skema database...');
      await pool.query(schema);
      console.log('Skema database berhasil dibuat.');
    } else {
      console.log('Skema database sudah ada, melewati pembuatan tabel.');
    }
  } finally {
    await pool.end();
  }

  await seed();
}

setup().catch((error) => {
  console.error('Setup database gagal:', error.message);
  process.exitCode = 1;
});

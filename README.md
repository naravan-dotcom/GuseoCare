# GuseoCare — Hospital Management Information System

**GuseoCare** adalah aplikasi web **Sistem Informasi Manajemen Rumah Sakit (SIMRS)** *full-stack* untuk **RS Pendidikan Universitas Guseo** yang dibangun menggunakan **Next.js (App Router)**, **PostgreSQL**, dan **Tailwind CSS**.

Aplikasi ini mengintegrasikan alur pelayanan rumah sakit secara menyeluruh mulai dari direktori publik dokter & poliklinik, pendaftaran janji temu pasien, konfirmasi & pemeriksaan klinis oleh dokter, penerbitan rekam medis & resep elektronik, pencetakan dokumen PDF, hingga manajemen farmasi, administrasi, serta analitik operasional rumah sakit.

## Fitur Utama

### 1. Portal Publik & Mode Tamu (*Continue as Guest*)

* **Halaman Beranda RS Pendidikan Universitas Guseo** dengan informasi layanan unggulan, unit poliklinik, dan kontak rumah sakit.
* **Direktori Dokter Interaktif** lengkap dengan spesialisasi poliklinik, bio singkat, dan jadwal praktik.
* Akses **"Lanjutkan sebagai Tamu"** langsung dari halaman login tanpa harus mendaftar terlebih dahulu.

### 2. Autentikasi, Otorisasi (RBAC), & Manajemen Profil

* **Role-Based Access Control (RBAC)** melalui **NextAuth (Credentials + JWT)** dan `middleware.js` untuk 3 peran: **Admin**, **Dokter**, dan **Pasien**.
* Registrasi mandiri untuk pasien baru serta proteksi rute dashboard sesuai peran.
* **Halaman Manajemen Profil (`/profile`)**: setiap pengguna dapat memperbarui nama lengkap, email, bio spesialisasi (khusus dokter), serta mengubah kata sandi secara mandiri.

### 3. Dashboard Pasien (`/dashboard/pasien`)

* **Pendaftaran Janji Temu (Booking)** dengan validasi kecocokan hari praktik dokter, pencegahan bentrok slot, dan ringkasan jadwal *sticky*.
* **Manajemen Jadwal & Status**: filter status (*Aktif* / *Selesai & Batal*), ubah jadwal (*Reschedule*), serta pembatalan mandiri untuk janji yang masih `pending`.
* **Riwayat Rekam Medis & Resep Obat**: melihat hasil diagnosis, tindakan klinis, anjuran dokter, status penyiapan resep farmasi, serta tombol **Cetak / Unduh PDF** berkop resmi rumah sakit.

### 4. Dashboard Dokter (`/dashboard/dokter`)

* **Antrean & Konfirmasi Pasien**: menyetujui (`approved`) atau menolak (`rejected` beserta alasan penolakan) pengajuan janji temu.
* **Pemeriksaan Klinis & E-Prescription**: input diagnosis, tindakan medis, catatan anjuran, dan resep obat dinamis yang otomatis terhubung ke instalasi farmasi.
* **Riwayat Pemeriksaan & Ekspor PDF**: daftar rekam medis pasien yang telah diperiksa beserta fitur **Cetak / Unduh PDF**.
* **Manajemen Jadwal Praktik (`ScheduleManagementTab`)**: CRUD jadwal praktik berdurasi tetap **30 menit** dengan validasi **anti tumpang tindih (*overlap*)** dan proteksi hapus jika jadwal sudah terikat janji temu.

### 5. Dashboard Admin & Instalasi Farmasi (`/dashboard/admin`)

* **Antrean Resep Farmasi**: memproses resep dari `menunggu diproses` → `siap diambil` (otomatis memotong stok gudang dalam transaksi database) → `sudah diambil`, lengkap dengan peringatan jika stok obat kurang.
* **Manajemen Stok Obat (CRUD)**: tambah, edit/restok, hapus obat (dengan proteksi relasi resep), filter status stok (*Tersedia*, *Stok Menipis*, *Stok Habis*), pencarian, dan **sorting** (*Nama A–Z, Z–A, Stok Terendah, Stok Tertinggi*).
* **Verifikasi & Monitoring Janji Temu**: memantau seluruh janji lintas poliklinik serta menyetujui/menolak janji berstatus `pending`.
* **Manajemen Pengguna (CRUD)**: kelola akun Admin, Dokter (termasuk penempatan Poliklinik & Bio), dan Pasien dengan filter peran, filter tanggal daftar, pencarian nama, **sorting nama (A–Z / Z–A)**, serta proteksi hapus pengguna yang memiliki riwayat transaksi.
* **Manajemen Poliklinik (CRUD)**: tambah, ubah, dan hapus unit poliklinik dengan proteksi *foreign key* apabila masih ada dokter terdaftar di poli tersebut.
* **Laporan & Analitik Operasional (`AnalyticsReportTab`)**: ringkasan KPI *real-time*, visualisasi jumlah pasien & kunjungan per poliklinik, statistik penggunaan obat beserta sisa stok, serta tabel kinerja dan tingkat penyelesaian konsultasi per dokter.

### 6. Fitur Opsional (*Advanced Upgrades*) yang Diimplementasikan

* **Laporan & Analitik (Admin)**: laporan jumlah pasien per poliklinik, kinerja dokter, dan statistik penggunaan obat secara *real-time*.
* **Filter & Sorting Nama Pengguna / Dokter** (A–Z, Z–A, Registrasi Terbaru) di Dashboard Admin.
* **Filter & Sorting Nama & Stok Obat** (A–Z, Z–A, Stok Terendah/Tertinggi, Status Stok) di Dashboard Admin.
* **Cetak / Ekspor Rekam Medis & Resep ke PDF** berkop resmi RS Pendidikan Universitas Guseo untuk Pasien dan Dokter.

## Teknologi yang Digunakan

* **Framework:** Next.js (App Router) & React
* **Styling:** Tailwind CSS
* **Database:** PostgreSQL (`pg`)
* **Keamanan & Autentikasi:** NextAuth v5 (Credentials + JWT), `bcryptjs`, Next.js Middleware
* **Arsitektur Data:** Server Components + Server Actions, dengan *service layer* untuk query & logika bisnis
* **Ekspor Dokumen:** Native Browser Print-to-PDF Template (`src/lib/printMedicalRecord.js`)

## Struktur Folder Proyek

```text
GuseoCare/
├── database/                               # Skema dan seeding database PostgreSQL
│   ├── schema.sql                          # Skema DDL struktur tabel, relasi, & indeks
│   └── seed.js                             # Skrip seeding data awal & akun demo (bcrypt)
│
├── public/                                 # Aset statis publik
│   ├── doctors/                            # Foto profil dokter (3.jpg - 13.jpg & .gitkeep)
│   ├── guseocare-logo.png                  # Logo dan favicon resmi GuseoCare
│   └── hospital-bg.webp                    # Gambar latar belakang halaman beranda & autentikasi
│
├── src/
│   ├── app/                                # Next.js App Router (Halaman UI & Route Handler Auth)
│   │   ├── actions/                        # Server Actions (mutasi data)
│   │   │   ├── appointments.js             # Booking, reschedule, approve/reject/cancel
│   │   │   ├── medicalRecords.js           # Simpan rekam medis & resep
│   │   │   ├── medicines.js                # CRUD obat farmasi
│   │   │   ├── polis.js                    # CRUD poliklinik
│   │   │   ├── prescriptions.js            # Proses status resep
│   │   │   ├── profile.js                  # Update profil pengguna
│   │   │   ├── schedules.js                # CRUD jadwal praktik dokter
│   │   │   └── users.js                    # CRUD pengguna (Admin)
│   │   ├── api/                            # Hanya route handler autentikasi
│   │   │   └── auth/
│   │   │       ├── [...nextauth]/route.js  # Handler NextAuth (login, logout, session)
│   │   │       ├── change-password/route.js # PATCH ubah kata sandi pengguna
│   │   │       └── register/route.js       # POST registrasi akun pasien baru
│   │   │
│   │   ├── dashboard/                      # Halaman portal berdasarkan peran (Server Component)
│   │   │   ├── admin/
│   │   │   │   ├── AdminDashboard.jsx      # UI dashboard Admin & Instalasi Farmasi
│   │   │   │   └── page.jsx                # Load data awal di server
│   │   │   ├── dokter/
│   │   │   │   ├── DoctorDashboard.jsx     # UI dashboard Praktik Dokter
│   │   │   │   └── page.jsx                # Load data awal di server
│   │   │   └── pasien/
│   │   │       ├── PatientDashboard.jsx    # UI dashboard Layanan Pasien
│   │   │       └── page.jsx                # Load data awal di server
│   │   │
│   │   ├── login/page.jsx                  # Halaman Masuk (Login) & Lanjutkan sebagai Tamu
│   │   ├── profile/
│   │   │   ├── ProfilePage.jsx             # UI Manajemen Profil & Ubah Kata Sandi
│   │   │   └── page.jsx                    # Load profil di server
│   │   ├── register/page.jsx               # Halaman Pendaftaran Akun Pasien
│   │   ├── globals.css                     # Konfigurasi CSS global & Tailwind CSS
│   │   ├── layout.js                       # Root layout aplikasi & metadata HTML
│   │   └── page.js                         # Halaman utama (Landing Page GuseoCare)
│   │
│   ├── components/                         # Komponen UI reusable
│   │   ├── admin/
│   │   │   ├── AnalyticsReportTab.jsx      # Tab laporan & analitik operasional (Admin)
│   │   │   ├── PoliManagementTab.jsx       # Tab CRUD manajemen poliklinik (Admin)
│   │   │   └── UserManagementTab.jsx       # Tab CRUD, filter, & sorting pengguna (Admin)
│   │   ├── dokter/
│   │   │   └── ScheduleManagementTab.jsx   # Tab CRUD jadwal praktik dokter
│   │   ├── ConfirmModal.jsx                # Modal konfirmasi penghapusan data
│   │   ├── DoctorCard.jsx                  # Kartu profil dokter dengan foto & fallback inisial
│   │   ├── DoctorDirectory.jsx             # Filter poliklinik & direktori dokter di beranda
│   │   ├── Footer.jsx                      # Footer informasi alamat, navigasi, kontak, & jam besuk
│   │   ├── Navbar.jsx                      # Navigasi atas responsif dengan indikator aktif
│   │   └── StatusBadge.jsx                 # Lencana warna status janji temu & resep farmasi
│   │
│   ├── lib/                                # Utilitas inti aplikasi
│   │   ├── actions/result.js               # Wrapper hasil Server Action ({ ok, ... })
│   │   ├── api/guard.js                    # Guard requireUser / requireRole
│   │   ├── api/response.js                 # Helper response & ApiError
│   │   ├── services/                       # Logika bisnis & query database per modul
│   │   ├── constants.js                    # Konstanta aplikasi (hari praktik, dsb.)
│   │   ├── db.js                           # Konfigurasi connection pool PostgreSQL (pg)
│   │   ├── format.js                       # Helper format tanggal & waktu
│   │   ├── printMedicalRecord.js           # Utilitas cetak / ekspor rekam medis & resep ke PDF
│   │   ├── roles.js                        # Definisi peran & path dashboard
│   │   └── session.js                      # getCurrentUser & requirePageUser
│   │
│   ├── auth.config.js                      # Konfigurasi NextAuth edge-safe (JWT callbacks)
│   ├── auth.js                             # NextAuth Credentials provider + verifikasi bcrypt
│   └── middleware.js                       # Proteksi rute otomatis & redirect berbasis peran
│
├── .env.example                            # Template variabel lingkungan (disalin ke .env.local)
├── .gitignore                              # Daftar file/folder yang tidak dilacak Git (.env.local, dll.)
├── eslint.config.mjs                       # Konfigurasi ESLint
├── jsconfig.json                           # Konfigurasi path alias (@/* -> ./src/*)
├── next.config.mjs                         # Konfigurasi Next.js
├── package-lock.json                       # Lockfile versi dependensi NPM
├── package.json                            # Daftar dependensi & skrip NPM
└── README.md                               # Dokumentasi proyek GuseoCare
```

## Ringkasan Skema Database (`database/schema.sql`)

| Tabel | Deskripsi |
| ----- | ----- |
| `users` | Menyimpan akun `admin`, `dokter`, dan `pasien` beserta password ter-hash. |
| `polis` | Daftar unit poliklinik rumah sakit. |
| `doctor_profiles` | Profil tambahan dokter (`poli_id`, `bio`) yang terhubung ke `users` dan `polis` (`ON DELETE RESTRICT`). |
| `schedules` | Slot jadwal praktik dokter berdurasi tetap 30 menit per hari. |
| `appointments` | Data janji temu pasien, keluhan, status (`pending`, `approved`, `done`, `rejected`, `cancelled`), dan alasan penolakan. |
| `medical_records` | Hasil diagnosis medis, tindakan klinis, dan catatan anjuran dokter per janji temu. |
| `medicines` | Katalog obat farmasi (`biasa` / `keras`) beserta jumlah stok gudang. |
| `prescriptions` | Header resep obat yang terhubung ke rekam medis dengan status (`menunggu diproses`, `siap diambil`, `sudah diambil`). |
| `prescription_items` | Rincian item obat dan kuantitas pada setiap resep. |

## Panduan Instalasi & Menjalankan Proyek

### 1. Prasyarat

* **Node.js** v18+
* **PostgreSQL** v14+

### 2. Clone Repository & Install Dependensi

```bash
git clone https://github.com/aliefnarfan/GuseoCare.git
cd GuseoCare
npm install
```

### 3. Konfigurasi Environment Variable

Salin `.env.example` menjadi `.env.local`, lalu sesuaikan kredensial PostgreSQL dan secret key Anda:

```bash
cp .env.example .env.local
```

Contoh isi `.env.local`:

```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/guseocare
AUTH_SECRET=rahasia_nextauth_yang_panjang_dan_aman
```

> `AUTH_SECRET` wajib diisi. Anda dapat membuatnya dengan `npx auth secret` atau `openssl rand -base64 32`.

### 4. Inisialisasi Database & Seeding Data Awal

Buat database baru di PostgreSQL (misalnya `guseocare`), lalu jalankan skema dan seed:

```bash
psql -U postgres -d guseocare -f database/schema.sql
npm run seed
```

> Skrip `npm run seed` membaca variabel dari `.env.local` melalui `node --env-file=.env.local`.

### 5. Jalankan Aplikasi (Mode Pengembangan)

```bash
npm run dev
```

Buka browser dan akses **`http://localhost:3000`**.

## Arsitektur Data

Halaman memakai **Server Components** untuk mengambil data awal langsung dari database melalui *service layer* (`src/lib/services`), sehingga tidak ada *client-side fetch* untuk data halaman. Mutasi data dilakukan melalui **Server Actions** (`src/app/actions`) yang memvalidasi sesi/peran, memanggil service, lalu `revalidatePath`. Route handler API hanya disisakan untuk kebutuhan autentikasi.

### Route Handler Autentikasi

| Modul | Method & Endpoint | Akses |
| ----- | ----- | ----- |
| **NextAuth** | `GET`, `POST /api/auth/[...nextauth]` (login, logout, session) | Publik / Terautentikasi |
| **Registrasi** | `POST /api/auth/register` | Publik |
| **Ubah Kata Sandi** | `PATCH /api/auth/change-password` | Terautentikasi |

### Server Actions

| Modul | Action | Akses |
| ----- | ----- | ----- |
| **Janji Temu** | `createAppointmentAction`, `updateAppointmentAction` | Pasien, Dokter, Admin |
| **Rekam Medis** | `createMedicalRecordAction` | Dokter |
| **Obat Farmasi** | `createMedicineAction`, `updateMedicineAction`, `deleteMedicineAction` | Admin |
| **Poliklinik** | `createPoliAction`, `updatePoliAction`, `deletePoliAction` | Admin |
| **Resep Farmasi** | `updatePrescriptionStatusAction` | Admin |
| **Jadwal Dokter** | `createScheduleAction`, `updateScheduleAction`, `deleteScheduleAction` | Dokter |
| **Pengguna** | `createUserAction`, `updateUserAction`, `deleteUserAction` | Admin |
| **Profil** | `updateProfileAction` | Terautentikasi |

## Identitas Pengembang

* **Nama:** Muh. Alief Nur Afanni Arfan
* **NIM:** H071251031
* **Program Studi:** Sistem Informasi
* **Institusi:** Universitas Hasanuddin
* **GitHub:** [@aliefnarfan](https://github.com/aliefnarfan)
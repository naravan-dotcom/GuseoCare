# GuseoCare — Hospital Management Information System

**GuseoCare** adalah aplikasi web **Sistem Informasi Manajemen Rumah Sakit (SIMRS)** *full-stack* untuk **RS Pendidikan Universitas Guseo** yang dibangun menggunakan **Next.js (App Router)**, **PostgreSQL**, dan **Tailwind CSS**.

Aplikasi ini mengintegrasikan alur pelayanan rumah sakit secara menyeluruh mulai dari direktori publik dokter & poliklinik, pendaftaran janji temu pasien, konfirmasi & pemeriksaan klinis oleh dokter, penerbitan rekam medis & resep elektronik, pencetakan dokumen PDF, hingga manajemen farmasi, administrasi, serta analitik operasional rumah sakit.

## Fitur Utama

### 1. Portal Publik & Mode Tamu (*Continue as Guest*)

* **Halaman Beranda RS Pendidikan Universitas Guseo** dengan informasi layanan unggulan, unit poliklinik, dan kontak rumah sakit.
* **Direktori Dokter Interaktif** lengkap dengan spesialisasi poliklinik, bio singkat, dan jadwal praktik.
* Akses **"Lanjutkan sebagai Tamu"** langsung dari halaman login tanpa harus mendaftar terlebih dahulu.
* Admin dan dokter yang membuka halaman publik (`/` atau `/daftardokter`) otomatis diarahkan ke dashboard sesuai perannya.

### 2. Autentikasi, Otorisasi (RBAC), & Manajemen Profil

* **Role-Based Access Control (RBAC)** melalui **NextAuth (Credentials + JWT)** dan `src/proxy.js` untuk 3 peran: **Admin**, **Dokter**, dan **Pasien**.
* Registrasi mandiri untuk pasien baru serta proteksi rute dashboard sesuai peran.
* **Halaman Manajemen Profil (`/profile`)**: setiap pengguna dapat memperbarui nama lengkap, email, bio spesialisasi (khusus dokter), serta mengubah kata sandi secara mandiri.
* Setelah kata sandi diubah, sesi lama otomatis tidak berlaku sehingga pengguna diminta login ulang.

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

## Keamanan

* **Hash kata sandi** menggunakan `bcryptjs` dengan `BCRYPT_ROUNDS` terpusat di `src/lib/constants.js`.
* **Validasi panjang kata sandi minimal 8 karakter** diterapkan konsisten pada registrasi, pembuatan pengguna oleh admin, pembaruan pengguna, dan perubahan kata sandi.
* **Rate limit login** berbasis email: maksimal **5 percobaan gagal per 15 menit**. Setelah batas tercapai, form login dikunci dan server menolak percobaan berikutnya (termasuk kredensial yang benar) sampai jendela waktu berakhir. Implementasi berada di `src/lib/auth/loginRateLimit.js`.
* **Invalidasi sesi setelah ganti kata sandi** menggunakan kolom `users.token_version`; JWT dengan versi lama ditolak oleh `getCurrentUser`.
* **Security headers** (CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS di produksi) dipasang global melalui `next.config.mjs`.
* **Proteksi rute berbasis peran** di `src/proxy.js`, ditambah pemeriksaan sesi di setiap Server Action dan API route.

> Catatan: rate limit login disimpan di memori proses server. Konfigurasi ini aman untuk deployment satu instance; untuk beberapa instance/serverless, ganti `Map` di `loginRateLimit.js` dengan Redis atau tabel database.

## Teknologi yang Digunakan

* **Framework:** Next.js 16 (App Router) & React 19
* **Styling:** Tailwind CSS v4 + komponen shadcn/ui
* **Database:** PostgreSQL (`pg`)
* **Keamanan & Autentikasi:** NextAuth v5 (Credentials + JWT), `bcryptjs`, Next.js Proxy
* **Arsitektur Data:** Server Components + Server Actions, dengan *service layer* dan *repository layer*
* **Ekspor Dokumen:** Native Browser Print-to-PDF Template (`src/lib/printMedicalRecord.js`)

## Struktur Folder Proyek

```text
GuseoCare/
├── database/
│   ├── schema.sql                          # Skema DDL lengkap (termasuk token_version)
│   ├── setup.mjs                           # Buat tabel (jika belum ada) + seed data demo
│   ├── seed.mjs                            # Seeding akun, jadwal, janji temu, rekam medis, resep
│   └── migrations/
│       └── 001_align_schema.sql            # Penyesuaian skema untuk database lama
│
├── public/                                 # Aset statis publik
│   ├── doctors/                            # Foto profil dokter
│   ├── guseocare-logo.png                  # Logo dan favicon resmi GuseoCare
│   └── hospital-bg.webp                    # Latar halaman beranda & autentikasi
│
├── src/
│   ├── app/                                # Next.js App Router
│   │   ├── api/auth/
│   │   │   ├── [...nextauth]/route.js      # Handler NextAuth (login, logout, session)
│   │   │   ├── change-password/route.js    # PATCH ubah kata sandi
│   │   │   └── register/route.js           # POST registrasi pasien baru
│   │   ├── dashboard/
│   │   │   ├── admin/                      # page.jsx, admin-client.jsx, action.js
│   │   │   ├── dokter/                     # page.jsx, dokter-client.jsx, action.js
│   │   │   └── pasien/                     # page.jsx, pasien-client.jsx, action.js
│   │   ├── login/page.jsx                  # Halaman masuk & lanjut sebagai tamu
│   │   ├── register/page.jsx               # Pendaftaran akun pasien
│   │   ├── profile/                        # page.jsx, profile-client.jsx, action.js
│   │   ├── daftardokter/page.jsx           # Direktori dokter publik
│   │   ├── globals.css                     # CSS global & Tailwind
│   │   ├── layout.jsx                      # Root layout & metadata
│   │   └── page.jsx                        # Landing page
│   │
│   ├── components/                         # Komponen UI reusable
│   │   ├── admin/                          # Analytics, User Management, Poli Management
│   │   ├── dashboard/                      # DashboardNav, DashboardTopbar
│   │   ├── dokter/                         # ScheduleManagementTab
│   │   ├── shared/                         # EmptyState, FeedbackAlert, MedicalRecordCard, dll.
│   │   ├── ui/                             # Komponen dasar shadcn/ui
│   │   ├── ConfirmModal.jsx
│   │   ├── DataPagination.jsx
│   │   ├── DoctorCard.jsx
│   │   ├── DoctorDirectory.jsx
│   │   ├── Footer.jsx
│   │   ├── Navbar.jsx
│   │   ├── ProfileMenu.jsx
│   │   └── StatusBadge.jsx
│   │
│   ├── fonts/                              # Font Geist (lokal)
│   │
│   ├── hooks/
│   │   ├── useDashboardTab.js              # Sinkronisasi tab dashboard dengan query string
│   │   ├── usePagination.js                # Pagination generik
│   │   └── use-mobile.js                   # Deteksi viewport mobile
│   │
│   ├── lib/
│   │   ├── actions/                        # Implementasi Server Action per domain
│   │   │   ├── appointments.js
│   │   │   ├── revalidate.js
│   │   │   └── result.js
│   │   ├── api/
│   │   │   ├── guard.js                    # requireUser / requireRole
│   │   │   └── response.js                 # ApiError, apiRoute, helper response
│   │   ├── auth/
│   │   │   └── loginRateLimit.js           # Rate limiter login in-memory
│   │   ├── db/
│   │   │   └── transaction.js              # Helper transaksi PostgreSQL
│   │   ├── domain/                         # Logika bisnis murni (tanpa I/O)
│   │   │   ├── appointments.js
│   │   │   └── schedules.js
│   │   ├── errors/
│   │   │   └── pg.js                       # Pemetaan error PostgreSQL ke pesan ramah
│   │   ├── repositories/                   # Query database per entitas
│   │   │   ├── appointments.js
│   │   │   ├── doctors.js
│   │   │   ├── medicines.js
│   │   │   └── polis.js
│   │   ├── services/                       # Orkestrasi logika bisnis + validasi
│   │   │   ├── appointments.js
│   │   │   ├── medicalRecords.js
│   │   │   ├── medicines.js
│   │   │   ├── passwords.js
│   │   │   ├── polis.js
│   │   │   ├── prescriptions.js
│   │   │   ├── profile.js
│   │   │   ├── schedules.js
│   │   │   └── users.js
│   │   ├── constants.js                    # Konstanta aplikasi & keamanan
│   │   ├── dashboardTabs.js                # Definisi tab per peran
│   │   ├── db.js                           # Connection pool PostgreSQL
│   │   ├── format.js                       # Format tanggal & waktu
│   │   ├── printMedicalRecord.js           # Cetak / ekspor rekam medis & resep
│   │   ├── roles.js                        # Peran & path dashboard
│   │   ├── session.js                      # getCurrentUser & requirePageUser
│   │   └── utils.js                        # cn() helper
│   │
│   ├── auth.config.js                      # Konfigurasi NextAuth edge-safe (JWT callbacks)
│   ├── auth.js                             # Credentials provider + rate limit + bcrypt
│   └── proxy.js                            # Proteksi rute & redirect berbasis peran
│
├── .env.example
├── .gitignore
├── eslint.config.mjs
├── jsconfig.json
├── next.config.mjs                         # Security headers
├── package-lock.json
├── package.json
└── README.md
```

## Ringkasan Skema Database (`database/schema.sql`)

| Tabel | Deskripsi |
| ----- | ----- |
| `users` | Akun `admin`, `dokter`, dan `pasien` beserta password ter-hash dan `token_version` untuk invalidasi sesi. |
| `polis` | Daftar unit poliklinik rumah sakit. |
| `doctor_profiles` | Profil tambahan dokter (`poli_id`, `bio`) yang terhubung ke `users` dan `polis` (`ON DELETE RESTRICT`). |
| `schedules` | Slot jadwal praktik dokter berdurasi tetap 30 menit per hari. |
| `appointments` | Data janji temu pasien, keluhan, status (`pending`, `approved`, `done`, `rejected`, `cancelled`), dan alasan penolakan. |
| `medical_records` | Hasil diagnosis medis, tindakan klinis, dan catatan anjuran dokter per janji temu. |
| `medicines` | Katalog obat farmasi (`biasa` / `keras`) beserta jumlah stok gudang. |
| `prescriptions` | Header resep obat yang terhubung ke rekam medis dengan status (`menunggu diproses`, `siap diambil`, `sudah diambil`). |
| `prescription_items` | Rincian item obat dan kuantitas pada setiap resep. |

## Data Demo

Seed menyediakan data yang siap dipakai untuk mencoba seluruh alur aplikasi:

| Data | Jumlah | Keterangan |
| ----- | ----- | ----- |
| Pengguna | 16 | 1 admin, 11 dokter, 4 pasien |
| Poliklinik | 3 | Bedah Umum, Penyakit Dalam, Umum |
| Jadwal praktik | 44 | 4 slot 30 menit per dokter, tersebar Senin–Sabtu |
| Janji temu | 11 | Mencakup `pending`, `approved`, `done`, `rejected`, dan `cancelled` |
| Rekam medis | 4 | Diagnosis, tindakan, dan catatan dokter |
| Resep | 3 | Status `menunggu diproses`, `siap diambil`, dan `sudah diambil` |
| Obat | 6 | Termasuk kategori `biasa` dan `keras` beserta stok awal |

Akun demo (password di-hash dengan bcrypt):

| Peran | Email | Password |
| ----- | ----- | ----- |
| Admin | `agus@guseocare.id` | `admin123` |
| Dokter | `bambang@guseocare.id` (dan 10 dokter lain) | `dokter123` |
| Pasien | `cecep@guseocare.id`, `ucok@guseocare.id`, `rina@guseocare.id`, `jaka@guseocare.id` | `pasien123` |

Tanggal janji temu dihitung relatif terhadap tanggal seed dijalankan, sehingga jadwal `pending`/`approved` selalu berada di masa depan dan data `done` di masa lalu. Seed bersifat idempotent: aman dijalankan berulang tanpa menggandakan data.

## Panduan Instalasi & Menjalankan Proyek

### Ringkasan Cepat

```bash
git clone https://github.com/aliefnarfan/GuseoCare.git
cd GuseoCare
npm install
createdb -U postgres guseocare
cp .env.example .env.local
# edit .env.local: isi DATABASE_URL dan AUTH_SECRET
npm run db:setup
npm run dev
```

> `npm install` hanya memasang dependensi; data demo baru dimasukkan oleh `npm run db:setup`.

### 1. Prasyarat

* **Node.js** v20.9+ (syarat Next.js 16)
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

Di PowerShell, perintah di atas dapat ditulis:

```powershell
Copy-Item .env.example .env.local
```

Contoh isi `.env.local`:

```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/guseocare
AUTH_SECRET=rahasia_nextauth_yang_panjang_dan_aman
```

> `AUTH_SECRET` wajib diisi. Anda dapat membuatnya dengan `npx auth secret` atau `openssl rand -base64 32`.

### 4. Inisialisasi Database & Seeding Data Awal

Buat database kosong di PostgreSQL terlebih dahulu (misalnya `guseocare`):

```bash
createdb -U postgres guseocare
```

> Jika `createdb` tidak tersedia di PATH, gunakan pgAdmin (*Create → Database*) atau jalankan dari folder instalasi PostgreSQL, misalnya `"C:\Program Files\PostgreSQL\16\bin\createdb.exe" -U postgres guseocare`.

Setelah database dibuat, jalankan satu perintah berikut:

```bash
npm run db:setup
```

Perintah ini akan:

1. Membuat seluruh tabel dari `database/schema.sql` jika belum ada.
2. Mengisi data demo (akun, jadwal, janji temu, rekam medis, resep, dan obat).

Jika tabel sudah ada dan hanya ingin mengisi/menyegarkan data demo, gunakan:

```bash
npm run seed
```

Alternatif manual:

```bash
psql -U postgres -d guseocare -f database/schema.sql
npm run seed
```

> `database/schema.sql` sudah mencakup seluruh perubahan terbaru, termasuk kolom `users.token_version`. Untuk database lama yang sudah berjalan, jalankan penyesuaian berikut satu kali:
>
> ```bash
> psql -U postgres -d guseocare -f database/migrations/001_align_schema.sql
> ```

> Kedua skrip membaca variabel dari `.env.local` melalui `node --env-file=.env.local`.

### 5. Jalankan Aplikasi

Mode pengembangan:

```bash
npm run dev
```

Mode produksi:

```bash
npm run build
npm start
```

Buka browser dan akses **`http://localhost:3000`**.

### 6. Pemeriksaan Kode

```bash
npm run lint
```

## Arsitektur Data

Halaman memakai **Server Components** (`page.jsx`) untuk mengambil data awal langsung dari database melalui *service layer* (`src/lib/services`), lalu meneruskannya ke komponen klien (`*-client.jsx`) untuk interaksi. Mutasi data dilakukan melalui **Server Actions** yang didefinisikan di `action.js` pada masing-masing folder rute, yang menipiskan (*thin wrapper*) implementasi di `src/lib/actions`.

Alur lapisan:

1. **Route** (`page.jsx`, `action.js`, `*-client.jsx`) — UI, validasi sesi, dan revalidate.
2. **Service** (`src/lib/services`) — validasi input, aturan bisnis, orkestrasi transaksi.
3. **Repository** (`src/lib/repositories`) — query SQL per entitas.
4. **Domain** (`src/lib/domain`) — logika murni yang dapat diuji tanpa database.
5. **Database** (`src/lib/db.js`, `src/lib/db/transaction.js`) — connection pool & transaksi.

Route handler API hanya disisakan untuk kebutuhan autentikasi.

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

| Nama | NIM |
| --- | --- |
| Ahmad Panrita Ilmi | H071251060 |
| Ahmad Alfaridzi | H071251052 |
| Muh. Alief Nur Afanni Arfan | H071251031 |
| Riskia Nur Azizah Ismail | H071251086 |
| Salwa Ainiyyah | H071251032 |

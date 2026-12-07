import Link from 'next/link';
import { getCurrentUser } from '@/lib/session';
import { listDoctorsWithSchedules } from '@/lib/repositories/doctors';
import { listPolis } from '@/lib/repositories/polis';
import Navbar from '@/components/Navbar';
import DoctorDirectory from '@/components/DoctorDirectory';
import Footer from '@/components/Footer';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Daftar Dokter',
  description:
    'Direktori lengkap dokter spesialis dan dokter umum Klinik Pendidikan Universitas Guseo beserta jadwal praktik dan polikliniknya.',
};

export default async function DoctorListPage() {
  const user = await getCurrentUser();

  const [polis, doctors] = await Promise.all([
    listPolis(),
    listDoctorsWithSchedules(),
  ]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar user={user} />

      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-teal-700"
        >
          <span aria-hidden="true">&larr;</span>
          <span>Kembali ke Beranda</span>
        </Link>

        <div className="mt-6">
          <DoctorDirectory
            doctors={doctors}
            polis={polis}
            isLoggedIn={Boolean(user)}
            userRole={user?.role}
            title="Semua Dokter GuseoCare"
            description="Telusuri seluruh dokter spesialis dan dokter umum. Gunakan pencarian nama atau filter poliklinik untuk menemukan dokter yang sesuai."
          />
        </div>
      </main>

      <Footer />
    </div>
  );
}

import { requirePageUser } from '@/lib/session';
import { ROLES } from '@/lib/roles';
import { resolveDashboardTab } from '@/lib/dashboardTabs';
import { listDoctorsWithSchedules } from '@/lib/repositories/doctors';
import { listAppointments } from '@/lib/services/appointments';
import { listMedicalRecords } from '@/lib/services/medicalRecords';
import PatientDashboard from './PatientDashboard';

export const dynamic = 'force-dynamic';

export default async function PatientDashboardPage({ searchParams }) {
  const user = await requirePageUser(ROLES.PASIEN);
  const { tab } = (await searchParams) || {};

  const [doctors, appointments, records] = await Promise.all([
    listDoctorsWithSchedules(),
    listAppointments(user),
    listMedicalRecords(user),
  ]);

  return (
    <PatientDashboard
      user={user}
      doctors={doctors}
      appointments={appointments}
      records={records}
      initialTab={resolveDashboardTab(ROLES.PASIEN, tab, 'booking')}
    />
  );
}

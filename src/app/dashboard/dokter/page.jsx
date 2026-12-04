import { requirePageUser } from '@/lib/session';
import { ROLES } from '@/lib/roles';
import { resolveDashboardTab } from '@/lib/dashboardTabs';
import { listAppointments } from '@/lib/services/appointments';
import { listMedicalRecords } from '@/lib/services/medicalRecords';
import { listMedicines } from '@/lib/services/medicines';
import { listSchedulesForDoctor } from '@/lib/services/schedules';
import DoctorDashboard from './DoctorDashboard';

export const dynamic = 'force-dynamic';

export default async function DoctorDashboardPage({ searchParams }) {
  const user = await requirePageUser(ROLES.DOKTER);
  const { tab } = (await searchParams) || {};

  const [appointments, records, medicines, schedules] = await Promise.all([
    listAppointments(user),
    listMedicalRecords(user),
    listMedicines(),
    listSchedulesForDoctor(user),
  ]);

  return (
    <DoctorDashboard
      user={user}
      appointments={appointments}
      records={records}
      medicines={medicines}
      schedules={schedules}
      initialTab={resolveDashboardTab(ROLES.DOKTER, tab, 'queue')}
    />
  );
}

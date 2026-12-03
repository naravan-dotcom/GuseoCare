import { requirePageUser } from '@/lib/session';
import { ROLES } from '@/lib/roles';
import { listAppointments } from '@/lib/services/appointments';
import { listMedicalRecords } from '@/lib/services/medicalRecords';
import { listMedicines } from '@/lib/services/medicines';
import { listSchedulesForDoctor } from '@/lib/services/schedules';
import DoctorDashboard from './DoctorDashboard';

export const dynamic = 'force-dynamic';

export default async function DoctorDashboardPage() {
  const user = await requirePageUser(ROLES.DOKTER);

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
    />
  );
}

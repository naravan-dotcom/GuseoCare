import { requirePageUser } from '@/lib/session';
import { ROLES } from '@/lib/roles';
import { resolveDashboardTab } from '@/lib/dashboardTabs';
import { listAppointments } from '@/lib/services/appointments';
import { listMedicines } from '@/lib/services/medicines';
import { listPolis } from '@/lib/services/polis';
import { listPrescriptions } from '@/lib/services/prescriptions';
import { listUsers } from '@/lib/services/users';
import AdminDashboard from './AdminDashboard';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage({ searchParams }) {
  const user = await requirePageUser(ROLES.ADMIN);
  const { tab } = (await searchParams) || {};

  const [prescriptions, medicines, appointments, users, polis] =
    await Promise.all([
      listPrescriptions(user),
      listMedicines(),
      listAppointments(user),
      listUsers(),
      listPolis(),
    ]);

  return (
    <AdminDashboard
      user={user}
      prescriptions={prescriptions}
      medicines={medicines}
      appointments={appointments}
      users={users}
      polis={polis}
      initialTab={resolveDashboardTab(ROLES.ADMIN, tab, 'prescriptions')}
    />
  );
}

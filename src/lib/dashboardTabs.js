export const DASHBOARD_TABS = Object.freeze({
  admin: Object.freeze([
    { id: 'prescriptions', label: 'Antrean Resep Farmasi' },
    { id: 'medicines', label: 'Manajemen Stok Obat' },
    { id: 'appointments', label: 'Verifikasi & Monitoring Janji' },
    { id: 'users', label: 'Manajemen Pengguna' },
    { id: 'polis', label: 'Manajemen Poli' },
    { id: 'analytics', label: 'Laporan & Analitik' },
  ]),
  dokter: Object.freeze([
    { id: 'queue', label: 'Antrean & Konfirmasi' },
    { id: 'records', label: 'Riwayat Pemeriksaan' },
    { id: 'schedules', label: 'Jadwal Praktik Saya' },
  ]),
  pasien: Object.freeze([
    { id: 'booking', label: 'Buat Janji Temu' },
    { id: 'appointments', label: 'Jadwal & Status' },
    { id: 'records', label: 'Rekam Medis & Resep' },
  ]),
});

export function dashboardTabsFor(role) {
  return DASHBOARD_TABS[role] || [];
}

export function resolveDashboardTab(role, value, fallback) {
  const candidate = Array.isArray(value) ? value[0] : value;
  const tabs = dashboardTabsFor(role);

  if (candidate && tabs.some((tab) => tab.id === candidate)) {
    return candidate;
  }

  return fallback ?? tabs[0]?.id ?? null;
}

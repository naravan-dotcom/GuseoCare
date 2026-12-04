export const ROLES = Object.freeze({
  ADMIN: 'admin',
  DOKTER: 'dokter',
  PASIEN: 'pasien',
});

export const ROLE_VALUES = Object.freeze(Object.values(ROLES));

export const ROLE_LABELS = Object.freeze({
  [ROLES.ADMIN]: 'Administrator',
  [ROLES.DOKTER]: 'Dokter',
  [ROLES.PASIEN]: 'Pasien',
});

export function roleLabelFor(role) {
  return ROLE_LABELS[role] || role || 'Pengguna';
}

export const ROLE_DASHBOARD = Object.freeze({
  [ROLES.ADMIN]: '/dashboard/admin',
  [ROLES.DOKTER]: '/dashboard/dokter',
  [ROLES.PASIEN]: '/dashboard/pasien',
});

export function dashboardPathFor(role, fallback = '/login') {
  return ROLE_DASHBOARD[role] || fallback;
}

export function roleFromDashboardPath(pathname = '') {
  return (
    Object.entries(ROLE_DASHBOARD).find(([, path]) =>
      pathname.startsWith(path)
    )?.[0] || null
  );
}

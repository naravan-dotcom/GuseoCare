import { revalidatePath } from 'next/cache';

const DASHBOARD_PATHS = [
  '/dashboard/admin',
  '/dashboard/dokter',
  '/dashboard/pasien',
];

export function revalidateDashboards(extraPaths = []) {
  for (const path of [...DASHBOARD_PATHS, ...extraPaths]) {
    revalidatePath(path);
  }
}

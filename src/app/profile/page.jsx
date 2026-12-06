import { requirePageUser } from '@/lib/session';
import { getProfile } from '@/lib/services/profile';
import ProfilePage from './profile-client';

export const dynamic = 'force-dynamic';

export default async function ProfileRoute() {
  const user = await requirePageUser();
  const profile = await getProfile(user.user_id);

  return <ProfilePage initialProfile={profile} />;
}

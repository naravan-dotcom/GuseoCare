'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signOut } from 'next-auth/react';
import Navbar from '@/components/Navbar';
import DashboardNav from '@/components/dashboard/DashboardNav';
import DashboardTopbar from '@/components/dashboard/DashboardTopbar';
import { MIN_PASSWORD_LENGTH } from '@/lib/constants';
import { dashboardTabsFor } from '@/lib/dashboardTabs';
import { formatDateID } from '@/lib/format';
import { dashboardPathFor } from '@/lib/roles';
import { updateProfileAction } from './action';
import FeedbackAlert from '@/components/shared/FeedbackAlert';
import { Button } from '@/components/ui/button';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export default function ProfilePage({ initialProfile }) {
  const router = useRouter();

  const [profile, setProfile] = useState(initialProfile);

  // State Edit Profil
  const [name, setName] = useState(initialProfile.name || '');
  const [email, setEmail] = useState(initialProfile.email || '');
  const [bio, setBio] = useState(initialProfile.bio || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState({
    type: '',
    message: '',
  });

  // State Ubah Password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState({
    type: '',
    message: '',
  });

  async function handleSaveProfile(e) {
    e.preventDefault();
    setProfileFeedback({ type: '', message: '' });

    if (!name.trim() || !email.trim()) {
      setProfileFeedback({
        type: 'error',
        message: 'Nama lengkap dan email wajib diisi.',
      });
      return;
    }

    setSavingProfile(true);
    try {
      const result = await updateProfileAction({
        name: name.trim(),
        email: email.trim(),
        bio: profile?.role === 'dokter' ? bio.trim() : undefined,
      });

      if (!result.ok) {
        setProfileFeedback({
          type: 'error',
          message: result.error || 'Gagal memperbarui profil.',
        });
        return;
      }

      setProfileFeedback({
        type: 'success',
        message: result.message || 'Profil berhasil diperbarui.',
      });
      setProfile((current) => ({ ...current, ...result.profile }));
      router.refresh();
    } catch {
      setProfileFeedback({
        type: 'error',
        message: 'Terjadi kesalahan.',
      });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setPasswordFeedback({ type: '', message: '' });

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordFeedback({
        type: 'error',
        message: 'Semua kolom kata sandi wajib diisi.',
      });
      return;
    }
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setPasswordFeedback({
        type: 'error',
        message: `Kata sandi baru minimal ${MIN_PASSWORD_LENGTH} karakter.`,
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({
        type: 'error',
        message: 'Konfirmasi kata sandi baru tidak cocok.',
      });
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          oldPassword: currentPassword,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPasswordFeedback({
          type: 'error',
          message: data.error || 'Gagal mengubah kata sandi.',
        });
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordFeedback({
        type: 'success',
        message:
          'Kata sandi berhasil diperbarui. Silakan masuk kembali dengan kata sandi baru.',
      });

      // Semua sesi lama sudah tidak valid, jadi paksa login ulang.
      await signOut({ callbackUrl: '/login' });
    } catch {
      setPasswordFeedback({
        type: 'error',
        message: 'Terjadi kesalahan jaringan.',
      });
    } finally {
      setSavingPassword(false);
    }
  }

  const dashboardHref = dashboardPathFor(profile?.role, '/dashboard/pasien');
  const isStaff = profile?.role === 'admin' || profile?.role === 'dokter';

  function handleDashboardTab(tabId) {
    router.push(`${dashboardHref}?tab=${tabId}`);
  }

  const content = (
    <>
      <section className="border-b border-slate-800 bg-slate-900 py-10 text-white">
        <div className="mx-auto flex max-w-4xl flex-col justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-teal-400">
              Manajemen Akun &amp; Profil
            </p>
            <h1 className="mt-1 text-2xl font-bold text-white">
              {profile?.name}
            </h1>
            <p className="mt-1 text-xs text-slate-300">
              Peran:{' '}
              <strong className="capitalize text-teal-300">
                {profile?.role}
              </strong>
              {profile?.role === 'dokter' && profile?.poli_name
                ? ` • ${profile.poli_name}`
                : ''}{' '}
              • Terdaftar sejak{' '}
              {formatDateID(profile?.created_at, { weekday: false })}
            </p>
          </div>
          <Button
            asChild
            variant="outline"
            className="h-9 rounded-xl border-slate-700 bg-slate-800 px-4 text-xs font-semibold text-white hover:border-teal-500 hover:bg-slate-800 hover:text-teal-300"
          >
            <Link href={dashboardHref}>← Kembali ke Dashboard</Link>
          </Button>
        </div>
      </section>

      <main className="mx-auto grid max-w-4xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-2">
        {/* Form Edit Informasi Pribadi */}
        <Card className="rounded-2xl ring-slate-200">
          <CardHeader>
            <CardTitle className="text-lg font-bold text-slate-900">
              Informasi Pribadi
            </CardTitle>
            <CardDescription className="text-xs">
              Perbarui nama lengkap, alamat email
              {profile?.role === 'dokter'
                ? ', dan bio spesialisasi Anda'
                : ''}
              .
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <FeedbackAlert feedback={profileFeedback} />

              <div className="space-y-1.5">
                <Label htmlFor="profile-name" className="text-sm font-medium text-slate-700">
                  Nama Lengkap <span className="text-rose-600">*</span>
                </Label>
                <Input
                  id="profile-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-10 rounded-xl px-3.5 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-email" className="text-sm font-medium text-slate-700">
                  Email <span className="text-rose-600">*</span>
                </Label>
                <Input
                  id="profile-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-10 rounded-xl px-3.5 text-sm"
                />
              </div>

              {profile?.role === 'dokter' && (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="profile-poli" className="text-sm font-medium text-slate-700">
                      Unit Poliklinik
                    </Label>
                    <Input
                      id="profile-poli"
                      type="text"
                      readOnly
                      value={profile?.poli_name || '-'}
                      className="h-10 cursor-not-allowed rounded-xl bg-slate-100 px-3.5 text-sm text-slate-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="profile-bio" className="text-sm font-medium text-slate-700">
                      Bio / Profil Spesialisasi
                    </Label>
                    <Textarea
                      id="profile-bio"
                      rows={3}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Tuliskan latar belakang atau keahlian klinis Anda..."
                      className="min-h-24 rounded-xl px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </>
              )}

              <Button
                type="submit"
                disabled={savingProfile}
                className="h-10 w-full rounded-xl text-xs font-semibold"
              >
                {savingProfile ? 'Menyimpan...' : 'Simpan Perubahan Profil'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Form Ubah Kata Sandi */}
        <Card className="rounded-2xl ring-slate-200">
          <CardHeader>
            <CardTitle className="text-lg font-bold text-slate-900">
              Keamanan Akun
            </CardTitle>
            <CardDescription className="text-xs">
              Ubah kata sandi akun Anda secara berkala untuk menjaga keamanan data.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <FeedbackAlert feedback={passwordFeedback} />

              <div className="space-y-1.5">
                <Label htmlFor="current-password" className="text-sm font-medium text-slate-700">
                  Kata Sandi Saat Ini <span className="text-rose-600">*</span>
                </Label>
                <Input
                  id="current-password"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="h-10 rounded-xl px-3.5 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="new-password" className="text-sm font-medium text-slate-700">
                  Kata Sandi Baru <span className="text-rose-600">*</span>
                </Label>
                <Input
                  id="new-password"
                  type="password"
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={`Minimal ${MIN_PASSWORD_LENGTH} karakter`}
                  className="h-10 rounded-xl px-3.5 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirm-password" className="text-sm font-medium text-slate-700">
                  Konfirmasi Kata Sandi Baru{' '}
                  <span className="text-rose-600">*</span>
                </Label>
                <Input
                  id="confirm-password"
                  type="password"
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="h-10 rounded-xl px-3.5 text-sm"
                />
              </div>

              <Button
                type="submit"
                disabled={savingPassword}
                className="h-10 w-full rounded-xl bg-slate-900 text-xs font-semibold hover:bg-slate-800"
              >
                {savingPassword ? 'Memperbarui...' : 'Perbarui Kata Sandi'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </>
  );

  if (isStaff) {
    const tabs = dashboardTabsFor(profile.role);

    return (
      <SidebarProvider
        defaultOpen
        className="h-svh overflow-hidden bg-slate-50 text-slate-900"
        style={{ '--sidebar-width': '18rem', '--sidebar-width-icon': '4.5rem' }}
      >
        <DashboardNav
          user={profile}
          tabs={tabs}
          activeTab="profile"
          onTabChange={handleDashboardTab}
        />

        <SidebarInset className="h-svh min-w-0 overflow-hidden bg-slate-50">
          <DashboardTopbar
            tabs={tabs}
            activeTab="profile"
            title="Profil Saya"
          />

          <div className="min-h-0 flex-1 overflow-y-auto">{content}</div>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar user={profile} />
      {content}
    </div>
  );
}
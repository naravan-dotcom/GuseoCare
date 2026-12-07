'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getSession, signIn } from 'next-auth/react';
import { CircleAlert } from 'lucide-react';
import { LOGIN_WINDOW_MS } from '@/lib/constants';
import { dashboardPathFor } from '@/lib/roles';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const LOGIN_LOCK_KEY = 'guseocare:login-lock';

function formatCountdown(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    try {
      const stored = Number(window.localStorage.getItem(LOGIN_LOCK_KEY) || 0);
      if (stored > Date.now()) {
        setLockedUntil(stored);
        setNow(Date.now());
      } else if (stored) {
        window.localStorage.removeItem(LOGIN_LOCK_KEY);
      }
    } catch {
      // localStorage tidak tersedia, abaikan.
    }
  }, []);

  useEffect(() => {
    if (!lockedUntil) return undefined;

    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [lockedUntil]);

  const isLocked = lockedUntil > now;
  const remainingSeconds = isLocked
    ? Math.max(1, Math.ceil((lockedUntil - now) / 1000))
    : 0;

  useEffect(() => {
    if (!lockedUntil || lockedUntil > now) return;

    setLockedUntil(0);
    setError('');
    try {
      window.localStorage.removeItem(LOGIN_LOCK_KEY);
    } catch {
      // localStorage tidak tersedia, abaikan.
    }
  }, [lockedUntil, now]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (isLocked) return;

    setError('');
    setLoading(true);

    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        if (result.code === 'rate_limited') {
          const until = Date.now() + LOGIN_WINDOW_MS;
          setLockedUntil(until);
          setNow(Date.now());
          setPassword('');
          try {
            window.localStorage.setItem(LOGIN_LOCK_KEY, String(until));
          } catch {
            // localStorage tidak tersedia, abaikan.
          }
        } else {
          setError('Email atau password salah.');
        }
        setLoading(false);
        return;
      }

      const session = await getSession();
      const role = session?.user?.role;
      router.push(dashboardPathFor(role, '/dashboard/pasien'));
      router.refresh();
    } catch {
      setError('Terjadi kesalahan saat masuk ke sistem.');
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-900 px-4 py-12">
      {/* Background Foto Rumah Sakit Blur */}
      <img
        src="/hospital-bg.webp"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full scale-105 object-cover blur-sm"
      />
      {/* Overlay Gelap Solid Lebih Transparan (Tanpa Gradasi) */}
      <div aria-hidden="true" className="absolute inset-0 bg-slate-900/50" />

      <Card className="relative z-10 w-full max-w-md rounded-2xl p-0 shadow-xl ring-slate-200">
        <CardContent className="p-8">
          <div className="mb-6 text-center">
            <Link
              href="/"
              className="mx-auto mb-3 inline-flex items-center justify-center"
            >
              <img
                src="/guseocare-logo.png"
                alt="Logo GuseoCare"
                className="h-16 w-16 scale-100 object-contain"
              />
            </Link>
            <h1 className="font-heading text-2xl font-bold tracking-tight text-slate-900">
              Masuk ke GuseoCare
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Portal Pasien, Dokter &amp; Administrasi RS Universitas Guseo
            </p>
          </div>

          {(isLocked || error) && (
            <Alert
              variant="destructive"
              className="mb-4 border-rose-200 bg-rose-50 text-rose-800"
            >
              <CircleAlert />
              <AlertDescription className="text-rose-800">
                {isLocked
                  ? `Terlalu banyak percobaan login gagal. Form dikunci, coba lagi dalam ${formatCountdown(remainingSeconds)}.`
                  : error}
              </AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-medium text-slate-700">
                Email Institusi / Pasien
              </Label>
              <Input
                id="email"
                type="email"
                required
                disabled={isLocked}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@guseocare.id"
                className="h-11 rounded-xl px-3.5 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="password"
                className="text-sm font-medium text-slate-700"
              >
                Kata Sandi
              </Label>
              <Input
                id="password"
                type="password"
                required
                disabled={isLocked}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-11 rounded-xl px-3.5 text-sm"
              />
            </div>

            <Button
              type="submit"
              disabled={loading || isLocked}
              className="h-11 w-full rounded-xl text-sm font-semibold"
            >
              {isLocked
                ? `Terkunci (${formatCountdown(remainingSeconds)})`
                : loading
                  ? 'Memverifikasi...'
                  : 'Masuk'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Belum punya akun pasien?{' '}
            <Link
              href="/register"
              className="font-semibold text-teal-600 hover:underline"
            >
              Daftar sekarang
            </Link>
          </p>

          {/* Tautan Lanjutkan sebagai Tamu (Continue as Guest) */}
          <div className="mt-5 border-t border-slate-100 pt-4 text-center">
            <Button
              asChild
              variant="outline"
              className="h-10 rounded-xl border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-700 hover:bg-teal-50 hover:text-teal-700"
            >
              <Link href="/">
                <span>Lanjutkan sebagai Tamu</span>
                <span>&rarr;</span>
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

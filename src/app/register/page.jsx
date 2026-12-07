'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CircleAlert } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Registrasi gagal.');
        setLoading(false);
        return;
      }

      router.push('/login');
    } catch {
      setError('Terjadi kesalahan jaringan.');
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
              Registrasi Pasien Baru
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Buat akun pasien untuk akses booking &amp; rekam medis GuseoCare
            </p>
          </div>

          {error && (
            <Alert
              variant="destructive"
              className="mb-4 border-rose-200 bg-rose-50 text-rose-800"
            >
              <CircleAlert />
              <AlertDescription className="text-rose-800">
                {error}
              </AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-sm font-medium text-slate-700">
                Nama Lengkap Pasien
              </Label>
              <Input
                id="name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Kang Ha-neul"
                className="h-11 rounded-xl px-3.5 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-medium text-slate-700">
                Alamat Email
              </Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="pasien@guseocare.id"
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
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
                className="h-11 rounded-xl px-3.5 text-sm"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="h-11 w-full rounded-xl text-sm font-semibold"
            >
              {loading ? 'Mendaftarkan...' : 'Daftar Akun Pasien'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Sudah memiliki akun?{' '}
            <Link
              href="/login"
              className="font-semibold text-teal-600 hover:underline"
            >
              Masuk di sini
            </Link>
          </p>

          {/* Tautan Kembali ke Beranda */}
          <div className="mt-5 border-t border-slate-100 pt-4 text-center">
            <Button
              asChild
              variant="link"
              className="h-auto p-0 text-sm font-semibold text-slate-600 hover:text-teal-600"
            >
              <Link href="/">
                <span>&larr;</span>
                <span>Kembali ke Beranda</span>
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

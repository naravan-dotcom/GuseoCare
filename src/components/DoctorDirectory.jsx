'use client';

import { useState } from 'react';
import Link from 'next/link';
import DoctorCard from '@/components/DoctorCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function DoctorDirectory({
  doctors,
  polis,
  isLoggedIn,
  userRole,
  showFilters = true,
  limit = null,
  showSeeAll = false,
  title = 'Tim Dokter & Profesor Klinis',
  description = 'Jadwal praktik resmi dokter spesialis dan dokter umum Klinik Universitas Guseo.',
}) {
  const [selectedPoli, setSelectedPoli] = useState('Semua');
  const [search, setSearch] = useState('');

  const query = search.trim().toLowerCase();

  const filteredDoctors = doctors.filter((doc) => {
    const matchesPoli =
      selectedPoli === 'Semua' || doc.poli_name === selectedPoli;
    const matchesSearch =
      !query ||
      doc.name.toLowerCase().includes(query) ||
      (doc.poli_name || '').toLowerCase().includes(query);

    return matchesPoli && matchesSearch;
  });

  const visibleDoctors = limit ? filteredDoctors.slice(0, limit) : filteredDoctors;

  return (
    <div>
      {/* Header & Counter */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {title}
          </h2>
          <p className="mt-2 text-sm text-slate-600">{description}</p>
        </div>
        <Badge className="self-start rounded-lg bg-teal-50 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-teal-800 hover:bg-teal-50 sm:self-auto">
          Menampilkan {visibleDoctors.length} dari {doctors.length} Dokter
        </Badge>
      </div>

      {showFilters && (
        <div className="mb-8 space-y-4">
          {/* Pencarian Nama Dokter */}
          <div className="max-w-md">
            <Input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama dokter atau poliklinik..."
              aria-label="Cari nama dokter atau poliklinik"
              className="h-10 w-full rounded-xl border-slate-200 px-4 text-sm"
            />
          </div>

          {/* Tombol Filter Poli (Solid Clinical Slate & Surgical Teal) */}
          <div className="flex flex-wrap gap-2.5">
            <Button
              type="button"
              variant={selectedPoli === 'Semua' ? 'default' : 'outline'}
              onClick={() => setSelectedPoli('Semua')}
              className={`h-9 rounded-xl px-4 text-xs font-semibold ${
                selectedPoli === 'Semua'
                  ? ''
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-400 hover:bg-white'
              }`}
            >
              Semua Poli ({doctors.length})
            </Button>

            {polis.map((poli) => {
              const count = doctors.filter((d) => d.poli_name === poli.name).length;
              const isActive = selectedPoli === poli.name;

              return (
                <Button
                  key={poli.poli_id}
                  type="button"
                  variant={isActive ? 'default' : 'outline'}
                  onClick={() => setSelectedPoli(poli.name)}
                  className={`h-9 rounded-xl px-4 text-xs font-semibold ${
                    isActive
                      ? ''
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-400 hover:bg-white'
                  }`}
                >
                  {poli.name} ({count})
                </Button>
              );
            })}
          </div>
        </div>
      )}

      {/* Grid Kartu Dokter */}
      {visibleDoctors.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visibleDoctors.map((doc) => (
            <DoctorCard
              key={doc.doctor_id}
              doctor={doc}
              isLoggedIn={isLoggedIn}
              userRole={userRole}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 py-12 text-center text-sm text-slate-500">
          Tidak ada dokter yang cocok dengan filter atau pencarian ini.
        </div>
      )}

      {/* Tombol Lihat Semua Dokter */}
      {showSeeAll && filteredDoctors.length > visibleDoctors.length && (
        <div className="mt-10 flex justify-center">
          <Button asChild className="h-auto rounded-xl px-6 py-3.5 text-sm font-semibold">
            <Link href="/daftardokter">
              <span>Lihat Semua Dokter</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}

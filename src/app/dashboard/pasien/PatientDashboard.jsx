'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import StatusBadge from '@/components/StatusBadge';
import { printMedicalRecordPDF } from '@/lib/printMedicalRecord';
import {
  formatDateID,
  getDayNameFromDate,
  toDateInputValue,
  todayDateInput,
} from '@/lib/format';
import {
  countAppointments,
  filterAppointmentsByStatus,
  sortAppointments,
} from '@/lib/domain/appointments';
import {
  createAppointmentAction,
  updateAppointmentAction,
} from '@/app/actions/appointments';
import ConfirmModal from '@/components/ConfirmModal';
import DataPagination from '@/components/DataPagination';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';

const PAGE_SIZE = 10;

export default function PatientDashboard({
  user,
  doctors,
  appointments,
  records,
  initialTab,
}) {
  const router = useRouter();
  const bookingSectionRef = useRef(null);

  function refreshData() {
    router.refresh();
  }

  function changeTab(tabId) {
    setActiveTab(tabId);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tabId);
      window.history.replaceState(null, '', url);
    }
  }

  const [activeTab, setActiveTab] = useState(initialTab || 'booking');

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);
  const [aptFilter, setAptFilter] = useState('all'); // 'all' | 'active' | 'history'
  const [aptPage, setAptPage] = useState(1);
  const [recordsPage, setRecordsPage] = useState(1);

  // Form Booking State
  const [selectedPoli, setSelectedPoli] = useState('Semua');
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [selectedSchId, setSelectedSchId] = useState('');
  const [aptDate, setAptDate] = useState('');
  const [complaint, setComplaint] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Modal Konfirmasi Pembatalan
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  // Modal Ubah Jadwal (Reschedule)
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleSchId, setRescheduleSchId] = useState('');
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleError, setRescheduleError] = useState('');
  const [rescheduling, setRescheduling] = useState(false);

  function navigateToBookingForm() {
    changeTab('booking');
    setTimeout(() => {
      bookingSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 60);
  }

  const poliOptions = useMemo(() => {
    const unique = Array.from(new Set(doctors.map((d) => d.poli_name)));
    return ['Semua', ...unique];
  }, [doctors]);

  const filteredDoctors = useMemo(() => {
    if (selectedPoli === 'Semua') return doctors;
    return doctors.filter((d) => d.poli_name === selectedPoli);
  }, [doctors, selectedPoli]);

  const selectedDoctor = useMemo(() => {
    return doctors.find((d) => String(d.doctor_id) === String(selectedDoctorId)) || null;
  }, [doctors, selectedDoctorId]);

  const selectedSchedule = useMemo(() => {
    if (!selectedDoctor) return null;
    return (
      selectedDoctor.schedules.find((s) => String(s.sch_id) === String(selectedSchId)) ||
      null
    );
  }, [selectedDoctor, selectedSchId]);

  const selectedDateDayName = getDayNameFromDate(aptDate);
  const isDayMismatch =
    selectedSchedule && aptDate && selectedDateDayName !== selectedSchedule.day;

  const sortedAppointments = useMemo(
    () => sortAppointments(appointments),
    [appointments]
  );

  const visibleAppointments = useMemo(
    () => filterAppointmentsByStatus(sortedAppointments, aptFilter),
    [sortedAppointments, aptFilter]
  );

  const appointmentCounts = useMemo(
    () => countAppointments(appointments),
    [appointments]
  );

  const aptTotalPages = Math.max(1, Math.ceil(visibleAppointments.length / PAGE_SIZE));
  const aptCurrentPage = Math.min(aptPage, aptTotalPages);
  const pagedAppointments = visibleAppointments.slice(
    (aptCurrentPage - 1) * PAGE_SIZE,
    aptCurrentPage * PAGE_SIZE
  );

  const recordsTotalPages = Math.max(1, Math.ceil(records.length / PAGE_SIZE));
  const recordsCurrentPage = Math.min(recordsPage, recordsTotalPages);
  const pagedRecords = records.slice(
    (recordsCurrentPage - 1) * PAGE_SIZE,
    recordsCurrentPage * PAGE_SIZE
  );

  useEffect(() => {
    setAptPage(1);
  }, [aptFilter]);

  const activeAppointmentsCount = appointmentCounts.active;
  const historyAppointmentsCount = appointmentCounts.history;

  async function handleBookingSubmit(e) {
    e.preventDefault();
    setFeedback({ type: '', message: '' });

    if (!selectedDoctorId || !selectedSchId || !aptDate || !complaint.trim()) {
      setFeedback({
        type: 'error',
        message: 'Harap lengkapi dokter, slot jadwal, tanggal kunjungan, dan keluhan.',
      });
      return;
    }

    if (isDayMismatch) {
      setFeedback({
        type: 'error',
        message: `Tanggal yang dipilih jatuh pada hari ${selectedDateDayName}, sedangkan jadwal slot ini khusus hari ${selectedSchedule.day}.`,
      });
      return;
    }

    setSubmitting(true);
    try {
      const result = await createAppointmentAction({
        doctor_id: Number(selectedDoctorId),
        sch_id: Number(selectedSchId),
        apt_date: aptDate,
        complaint: complaint.trim(),
      });

      if (!result.ok) {
        setFeedback({
          type: 'error',
          message: result.error || 'Gagal mengajukan janji temu.',
        });
        setSubmitting(false);
        return;
      }

      setFeedback({
        type: 'success',
        message: 'Pengajuan janji temu berhasil dikirim dan menunggu konfirmasi.',
      });
      setSelectedSchId('');
      setAptDate('');
      setComplaint('');
      refreshData();
      setAptFilter('active');
      changeTab('appointments');
    } catch {
      setFeedback({
        type: 'error',
        message: 'Terjadi kesalahan saat mengirim pengajuan.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmCancelAppointment() {
    if (!cancelTarget) return;
    const aptId = cancelTarget.apt_id;
    setCancellingId(aptId);
    try {
      const result = await updateAppointmentAction(aptId, {
        status: 'cancelled',
      });

      if (result.ok) {
        setCancelTarget(null);
        refreshData();
      } else {
        alert(result.error || 'Gagal membatalkan janji temu.');
      }
    } finally {
      setCancellingId(null);
    }
  }

  function openRescheduleModal(apt) {
    setRescheduleTarget(apt);
    setRescheduleSchId(String(apt.sch_id));
    setRescheduleDate(toDateInputValue(apt.booking_date || apt.apt_date));
    setRescheduleError('');
  }

  const rescheduleDoctor = useMemo(() => {
    if (!rescheduleTarget) return null;
    return (
      doctors.find((d) => String(d.doctor_id) === String(rescheduleTarget.doctor_id)) ||
      null
    );
  }, [doctors, rescheduleTarget]);

  const rescheduleSelectedSlot = useMemo(() => {
    if (!rescheduleDoctor) return null;
    return (
      rescheduleDoctor.schedules.find(
        (s) => String(s.sch_id) === String(rescheduleSchId)
      ) || null
    );
  }, [rescheduleDoctor, rescheduleSchId]);

  const rescheduleDayName = getDayNameFromDate(rescheduleDate);
  const isRescheduleDayMismatch =
    rescheduleSelectedSlot &&
    rescheduleDate &&
    rescheduleDayName !== rescheduleSelectedSlot.day;

  async function handleRescheduleSubmit(e) {
    e.preventDefault();
    if (!rescheduleTarget) return;
    setRescheduleError('');

    if (!rescheduleSchId || !rescheduleDate) {
      setRescheduleError('Harap pilih slot jadwal dan tanggal kunjungan baru.');
      return;
    }

    if (isRescheduleDayMismatch) {
      setRescheduleError(
        `Tanggal yang dipilih jatuh pada hari ${rescheduleDayName}, sedangkan slot praktik ini khusus hari ${rescheduleSelectedSlot.day}.`
      );
      return;
    }

    setRescheduling(true);
    try {
      const result = await updateAppointmentAction(rescheduleTarget.apt_id, {
        sch_id: Number(rescheduleSchId),
        booking_date: rescheduleDate,
      });

      if (!result.ok) {
        setRescheduleError(
          result.error || 'Gagal memperbarui jadwal janji temu.'
        );
        return;
      }

      setRescheduleTarget(null);
      refreshData();
    } catch {
      setRescheduleError('Terjadi kesalahan saat mengubah jadwal.');
    } finally {
      setRescheduling(false);
    }
  }

  const todayStr = todayDateInput();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar user={user} />

      {/* Header Portal Pasien */}
      <section className="border-b border-slate-800 bg-slate-900 py-10 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-teal-400">
                Portal Layanan Pasien
              </p>
              <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Selamat Datang, {user?.name}
              </h1>
              <p className="mt-1 text-sm text-slate-300">
                Kelola jadwal konsultasi dokter spesialis, riwayat pemeriksaan klinis, dan
                resep farmasi Anda.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:flex">
              <div className="rounded-xl border border-slate-700 bg-slate-800 px-5 py-3">
                <span className="block text-xs font-medium text-slate-400">
                  Janji Temu Aktif
                </span>
                <span className="mt-0.5 block text-2xl font-bold text-white">
                  {activeAppointmentsCount}
                </span>
              </div>
              <div className="rounded-xl border border-slate-700 bg-slate-800 px-5 py-3">
                <span className="block text-xs font-medium text-slate-400">
                  Riwayat Rekam Medis
                </span>
                <span className="mt-0.5 block text-2xl font-bold text-teal-400">
                  {records.length}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sub-Navigasi Tab Dashboard */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl gap-6 overflow-x-auto px-4 sm:px-6 lg:px-8">
          {[
            { id: 'booking', label: 'Buat Janji Temu' },
            {
              id: 'appointments',
              label: `Jadwal & Status (${appointments.length})`,
            },
            {
              id: 'records',
              label: `Rekam Medis & Resep (${records.length})`,
            },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => changeTab(tab.id)}
                className={`relative whitespace-nowrap py-4 text-sm font-semibold transition-colors ${
                  isActive
                    ? 'text-teal-600'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
                <span
                  className={`absolute bottom-0 left-0 right-0 h-0.5 bg-teal-600 transition-transform duration-200 ${
                    isActive ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Konten Utama */}
      <main
        ref={bookingSectionRef}
        className="mx-auto max-w-7xl scroll-mt-20 px-4 py-10 sm:px-6 lg:px-8"
      >
        {/* TAB 1: FORM BOOKING JANJI TEMU */}
        {activeTab === 'booking' && (
          <div className="grid items-start gap-8 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      Formulir Pendaftaran Konsultasi
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Pilih poliklinik, dokter spesialis, dan slot waktu praktik yang
                      tersedia.
                    </p>
                  </div>
                  <span className="text-xs font-medium text-slate-500">
                    <span className="font-bold text-rose-600">*</span> Wajib diisi
                  </span>
                </div>

                {feedback.message && (
                  <Alert
                    variant={feedback.type === 'error' ? 'destructive' : 'default'}
                    className={
                      feedback.type === 'error'
                        ? 'mt-5 border-rose-200 bg-rose-50 text-rose-800'
                        : 'mt-5 border-emerald-200 bg-emerald-50 text-emerald-800'
                    }
                  >
                    <AlertDescription
                      className={
                        feedback.type === 'error'
                          ? 'text-rose-800'
                          : 'text-emerald-800'
                      }
                    >
                      {feedback.message}
                    </AlertDescription>
                  </Alert>
                )}

                <form onSubmit={handleBookingSubmit} className="mt-6 space-y-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium text-slate-700">
                        1. Unit Poliklinik
                      </Label>
                      <Select
                        value={selectedPoli}
                        onValueChange={(value) => {
                          setSelectedPoli(value);
                          setSelectedDoctorId('');
                          setSelectedSchId('');
                        }}
                      >
                        <SelectTrigger className="h-10 w-full rounded-xl px-3.5 text-sm">
                          <SelectValue placeholder="Pilih poliklinik" />
                        </SelectTrigger>
                        <SelectContent>
                          {poliOptions.map((poli) => (
                            <SelectItem key={poli} value={poli}>
                              {poli === 'Semua' ? 'Semua Poliklinik' : poli}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium text-slate-700">
                        2. Dokter Pemeriksa <span className="text-rose-600">*</span>
                      </Label>
                      <Select
                        value={selectedDoctorId}
                        onValueChange={(value) => {
                          setSelectedDoctorId(value);
                          setSelectedSchId('');
                        }}
                      >
                        <SelectTrigger className="h-10 w-full rounded-xl px-3.5 text-sm">
                          <SelectValue placeholder="Pilih dokter" />
                        </SelectTrigger>
                        <SelectContent>
                          {filteredDoctors.map((doc) => (
                            <SelectItem
                              key={doc.doctor_id}
                              value={String(doc.doctor_id)}
                            >
                              {doc.name} ({doc.poli_name})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      3. Slot Jadwal Praktik (Durasi 30 Menit){' '}
                      <span className="text-rose-600">*</span>
                    </label>
                    {!selectedDoctor ? (
                      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-xs text-slate-500">
                        Pilih dokter terlebih dahulu untuk melihat slot hari dan jam praktik.
                      </div>
                    ) : (
                      <div className="grid gap-2.5 sm:grid-cols-3">
                        {selectedDoctor.schedules.map((sch) => {
                          const isSelected = String(selectedSchId) === String(sch.sch_id);
                          return (
                            <Button
                              key={sch.sch_id}
                              type="button"
                              variant={isSelected ? 'default' : 'outline'}
                              onClick={() => setSelectedSchId(String(sch.sch_id))}
                              className={`h-auto justify-start whitespace-normal rounded-xl px-3.5 py-3 text-left ${
                                isSelected
                                  ? ''
                                  : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-teal-400 hover:bg-white'
                              }`}
                            >
                              <span className="block text-xs font-bold uppercase tracking-wider">
                                {sch.day}
                              </span>
                              <span
                                className={`mt-0.5 block text-sm font-semibold ${
                                  isSelected ? 'text-teal-50' : 'text-slate-600'
                                }`}
                              >
                                Pukul {String(sch.start_time).slice(0, 5)} WITA
                              </span>
                            </Button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="apt-date" className="text-sm font-medium text-slate-700">
                      4. Tanggal Kunjungan <span className="text-rose-600">*</span>
                    </Label>
                    <Input
                      id="apt-date"
                      type="date"
                      required
                      min={todayStr}
                      value={aptDate}
                      onChange={(e) => setAptDate(e.target.value)}
                      className="h-10 w-full rounded-xl px-3.5 text-sm sm:max-w-xs"
                    />
                    {selectedSchedule && (
                      <p className="mt-1.5 text-xs text-slate-500">
                        Pastikan tanggal yang dipilih jatuh pada hari{' '}
                        <strong className="text-slate-800">{selectedSchedule.day}</strong>.
                        {aptDate && (
                          <span
                            className={`ml-1.5 font-semibold ${
                              isDayMismatch ? 'text-rose-600' : 'text-teal-700'
                            }`}
                          >
                            (Tanggal dipilih: Hari {selectedDateDayName})
                          </span>
                        )}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="apt-complaint" className="text-sm font-medium text-slate-700">
                      5. Keluhan Utama &amp; Gejala <span className="text-rose-600">*</span>
                    </Label>
                    <Textarea
                      id="apt-complaint"
                      rows={3}
                      required
                      value={complaint}
                      onChange={(e) => setComplaint(e.target.value)}
                      placeholder="Jelaskan keluhan medis atau gejala yang Anda rasakan..."
                      className="min-h-24 rounded-xl px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={submitting || Boolean(isDayMismatch)}
                    className="h-11 rounded-xl px-6 text-sm font-semibold"
                  >
                    {submitting ? 'Mengirim Pengajuan...' : 'Ajukan Janji Temu'}
                  </Button>
                </form>
              </div>
            </div>

            {/* Panel Sticky: Ringkasan Janji Temu */}
            <div className="sticky top-24 self-start">
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                  Ringkasan Janji Temu
                </h3>
                {selectedDoctor ? (
                  <div className="mt-4">
                    <span className="inline-block rounded-md bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800">
                      {selectedDoctor.poli_name}
                    </span>
                    <p className="mt-3 text-lg font-bold text-slate-900">
                      {selectedDoctor.name}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {selectedDoctor.bio}
                    </p>

                    <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">Slot Praktik</span>
                        <span className="font-semibold text-slate-900">
                          {selectedSchedule
                            ? `${selectedSchedule.day}, ${String(
                                selectedSchedule.start_time
                              ).slice(0, 5)} WITA`
                            : 'Belum dipilih'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">Tanggal Kunjungan</span>
                        <span
                          className={`text-right font-semibold ${
                            isDayMismatch ? 'text-rose-600' : 'text-slate-900'
                          }`}
                        >
                          {aptDate ? formatDateID(aptDate) : 'Belum dipilih'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 border-t border-slate-200 pt-4 text-xs text-slate-600">
                      <p className="font-semibold text-slate-800">Ketentuan Kunjungan:</p>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4">
                        <li>Satu slot jadwal hanya berlaku untuk satu pasien.</li>
                        <li>Harap hadir 15 menit sebelum jam konsultasi dimulai.</li>
                        <li>
                          Perubahan jadwal atau pembatalan mandiri hanya dapat dilakukan
                          sebelum status disetujui.
                        </li>
                      </ul>
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-slate-500">
                    Pilih dokter pada formulir di samping untuk melihat informasi
                    spesialisasi dan ringkasan jadwal konsultasi Anda secara langsung.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: DAFTAR & STATUS JANJI TEMU */}
        {activeTab === 'appointments' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Daftar Janji Temu Konsultasi
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Jadwal aktif diurutkan berdasarkan tanggal kunjungan terdekat.
                </p>
              </div>
              <Button
                onClick={navigateToBookingForm}
                className="h-9 rounded-xl px-4 text-xs font-semibold"
              >
                + Buat Janji Baru
              </Button>
            </div>

            {/* Filter Pill Status */}
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'all', label: `Semua (${appointments.length})` },
                { id: 'active', label: `Aktif (${activeAppointmentsCount})` },
                { id: 'history', label: `Selesai / Batal (${historyAppointmentsCount})` },
              ].map((pill) => {
                const isPillActive = aptFilter === pill.id;
                return (
                  <Button
                    key={pill.id}
                    type="button"
                    variant={isPillActive ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setAptFilter(pill.id)}
                    className={`h-8 rounded-full px-3.5 text-xs font-semibold ${
                      isPillActive
                        ? ''
                        : 'border-slate-300 text-slate-600 hover:border-slate-400 hover:text-slate-900'
                    }`}
                  >
                    {pill.label}
                  </Button>
                );
              })}
            </div>

            {visibleAppointments.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center">
                <p className="text-sm text-slate-500">
                  {appointments.length === 0
                    ? 'Belum ada riwayat pengajuan janji temu.'
                    : 'Tidak ada janji temu pada kategori filter ini.'}
                </p>
                {appointments.length === 0 && (
                  <Button
                    onClick={navigateToBookingForm}
                    className="mt-4 h-9 rounded-xl px-4 text-xs font-semibold"
                  >
                    + Buat Janji Temu Pertama
                  </Button>
                )}
              </div>
            ) : (
              <div className="grid gap-4">
                {pagedAppointments.map((apt, idx) => {
                  const isNearestActive =
                    idx === 0 &&
                    (apt.status === 'pending' || apt.status === 'approved');

                  return (
                    <div
                      key={apt.apt_id}
                      className={`flex flex-col justify-between gap-4 rounded-2xl border bg-white p-6 md:flex-row md:items-center ${
                        isNearestActive
                          ? 'border-teal-300 ring-1 ring-teal-100'
                          : 'border-slate-200'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <Badge
                            variant="secondary"
                            className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700"
                          >
                            #{apt.apt_id}
                          </Badge>
                          <span className="text-xs font-semibold text-teal-700">
                            {apt.poli_name}
                          </span>
                          <StatusBadge status={apt.status} />
                          {isNearestActive && (
                            <Badge className="rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700 hover:bg-teal-50">
                              Jadwal Terdekat
                            </Badge>
                          )}
                        </div>

                        <h3 className="text-lg font-bold text-slate-900">
                          {apt.doctor_name}
                        </h3>

                        <p className="text-sm font-medium text-slate-700">
                          Jadwal: {formatDateID(apt.booking_date || apt.apt_date)} • Pukul{' '}
                          {String(apt.start_time).slice(0, 5)} WITA ({apt.duration} menit)
                        </p>

                        <p className="text-sm text-slate-600">
                          <span className="font-semibold text-slate-800">Keluhan:</span>{' '}
                          {apt.complaint}
                        </p>

                        {apt.status === 'rejected' &&
                          (apt.rejection_reason || apt.reject_reason) && (
                            <div className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-800">
                              <strong>Alasan Penolakan:</strong>{' '}
                              {apt.rejection_reason || apt.reject_reason}
                            </div>
                          )}
                      </div>

                      {apt.status === 'pending' && (
                        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openRescheduleModal(apt)}
                            className="h-9 rounded-xl text-xs font-semibold hover:border-teal-600 hover:text-teal-700"
                          >
                            Ubah Jadwal
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={cancellingId === apt.apt_id}
                            onClick={() => setCancelTarget(apt)}
                            className="h-9 rounded-xl border-rose-300 text-xs font-semibold text-rose-700 hover:bg-rose-50 hover:text-rose-700"
                          >
                            {cancellingId === apt.apt_id
                              ? 'Membatalkan...'
                              : 'Batalkan Janji'}
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            <DataPagination
              page={aptCurrentPage}
              totalPages={aptTotalPages}
              onPageChange={setAptPage}
              totalItems={visibleAppointments.length}
              pageSize={PAGE_SIZE}
            />
          </div>
        )}

        {/* TAB 3: REKAM MEDIS & RESEP FARMASI */}
        {activeTab === 'records' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Riwayat Rekam Medis & Resep Obat
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Hasil pemeriksaan dokter beserta status penyiapan obat di instalasi
                farmasi.
              </p>
            </div>

            {records.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center">
                <p className="text-sm font-medium text-slate-600">
                  Belum ada catatan rekam medis yang tersimpan.
                </p>
                <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
                  Hasil diagnosis dokter dan rincian resep obat akan muncul di sini
                  setelah konsultasi Anda selesai diperiksa.
                </p>
                <Button
                  onClick={navigateToBookingForm}
                  className="mt-5 h-9 rounded-xl px-4 text-xs font-semibold"
                >
                  + Buat Janji Konsultasi
                </Button>
              </div>
            ) : (
              <div className="grid gap-6">
                {pagedRecords.map((rec) => (
                  <div
                    key={rec.mr_id}
                    className="rounded-2xl border border-slate-200 bg-white p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                      <div>
                        <span className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                          {rec.poli_name} • {formatDateID(rec.booking_date)}
                        </span>
                        <h3 className="mt-1 text-lg font-bold text-slate-900">
                          {rec.doctor_name}
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        {rec.prs_id && rec.prescription_status && (
                          <StatusBadge status={rec.prescription_status} />
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            printMedicalRecordPDF(rec, {
                              patientName: user?.name,
                            })
                          }
                          className="h-8 rounded-xl text-xs font-semibold hover:border-teal-600 hover:bg-teal-50 hover:text-teal-700"
                        >
                          Cetak / Unduh PDF
                        </Button>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-4 sm:grid-cols-3">
                      <div className="rounded-xl bg-slate-50 p-4">
                        <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Diagnosis Medis
                        </span>
                        <p className="mt-1 text-sm font-bold text-slate-900">
                          {rec.diagnosis}
                        </p>
                      </div>

                      <div className="rounded-xl bg-slate-50 p-4">
                        <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Tindakan Klinis
                        </span>
                        <p className="mt-1 text-sm font-medium text-slate-800">
                          {rec.action || '-'}
                        </p>
                      </div>

                      <div className="rounded-xl bg-slate-50 p-4">
                        <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Catatan & Anjuran Dokter
                        </span>
                        <p className="mt-1 text-sm text-slate-700">
                          {rec.notes || '-'}
                        </p>
                      </div>
                    </div>

                    {rec.prs_id &&
                      Array.isArray(rec.prescription_items) &&
                      rec.prescription_items.length > 0 && (
                        <div className="mt-5 border-t border-slate-200 pt-4">
                          <div className="mb-3 flex items-center justify-between">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                              Rincian Resep Obat (No. Resep #{rec.prs_id})
                            </h4>
                          </div>

                          <div className="overflow-x-auto rounded-xl border border-slate-200">
                            <Table>
                              <TableHeader className="bg-slate-50">
                                <TableRow className="border-slate-200 hover:bg-transparent">
                                  <TableHead className="px-4 py-2.5 text-xs font-semibold uppercase text-slate-600">
                                    Nama Obat
                                  </TableHead>
                                  <TableHead className="px-4 py-2.5 text-xs font-semibold uppercase text-slate-600">
                                    Kategori
                                  </TableHead>
                                  <TableHead className="px-4 py-2.5 text-xs font-semibold uppercase text-slate-600">
                                    Jumlah
                                  </TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {rec.prescription_items.map((item, idx) => (
                                  <TableRow
                                    key={item.prsi_id || idx}
                                    className="border-slate-200 hover:bg-slate-50/70"
                                  >
                                    <TableCell className="px-4 py-3 font-semibold text-slate-900">
                                      {item.medicine_name}
                                    </TableCell>
                                    <TableCell className="px-4 py-3">
                                      <Badge
                                        className={`rounded px-2 py-0.5 text-xs font-semibold capitalize ${
                                          item.medicine_type === 'keras'
                                            ? 'bg-rose-100 text-rose-800 hover:bg-rose-100'
                                            : 'bg-slate-100 text-slate-700 hover:bg-slate-100'
                                        }`}
                                      >
                                        {item.medicine_type}
                                      </Badge>
                                    </TableCell>
                                    <TableCell className="px-4 py-3 font-medium text-slate-800">
                                      {item.quantity} unit
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        </div>
                      )}
                  </div>
                ))}
              </div>
            )}
            <DataPagination
              page={recordsCurrentPage}
              totalPages={recordsTotalPages}
              onPageChange={setRecordsPage}
              totalItems={records.length}
              pageSize={PAGE_SIZE}
            />
          </div>
        )}
      </main>

      {/* MODAL KONFIRMASI PEMBATALAN JANJI TEMU */}
      <ConfirmModal
        open={Boolean(cancelTarget)}
        title={
          cancelTarget ? `Batalkan Janji Temu #${cancelTarget.apt_id}?` : 'Batalkan Janji Temu?'
        }
        message={
          cancelTarget
            ? `Anda akan membatalkan konsultasi dengan ${cancelTarget.doctor_name} pada ${formatDateID(
                cancelTarget.booking_date || cancelTarget.apt_date
              )} pukul ${String(cancelTarget.start_time).slice(
                0,
                5
              )} WITA. Tindakan ini tidak dapat diurungkan.`
            : ''
        }
        confirmText="Ya, Batalkan Janji"
        cancelText="Kembali"
        loading={Boolean(cancellingId)}
        onCancel={() => setCancelTarget(null)}
        onConfirm={confirmCancelAppointment}
      />

      {/* MODAL UBAH JADWAL (RESCHEDULE) */}
      <Dialog
        open={Boolean(rescheduleTarget)}
        onOpenChange={(open) => {
          if (!open && !rescheduling) setRescheduleTarget(null);
        }}
      >
        <DialogContent className="max-w-lg sm:max-w-lg">
          <DialogHeader>
            <span className="text-xs font-semibold uppercase tracking-wider text-teal-700">
              Ubah Jadwal Konsultasi #{rescheduleTarget?.apt_id}
            </span>
            <DialogTitle>{rescheduleTarget?.doctor_name}</DialogTitle>
            <DialogDescription>{rescheduleTarget?.poli_name}</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleRescheduleSubmit} className="space-y-4">
            {rescheduleError && (
              <Alert
                variant="destructive"
                className="border-rose-200 bg-rose-50 text-rose-800"
              >
                <AlertDescription className="text-rose-800">
                  {rescheduleError}
                </AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                1. Pilih Slot Praktik Baru
              </Label>
              {rescheduleDoctor ? (
                <div className="grid gap-2 sm:grid-cols-3">
                  {rescheduleDoctor.schedules.map((sch) => {
                    const isSel = String(rescheduleSchId) === String(sch.sch_id);
                    return (
                      <Button
                        key={sch.sch_id}
                        type="button"
                        variant={isSel ? 'default' : 'outline'}
                        onClick={() => setRescheduleSchId(String(sch.sch_id))}
                        className={`h-auto justify-start whitespace-normal rounded-xl px-3 py-2.5 text-left ${
                          isSel
                            ? ''
                            : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-teal-400 hover:bg-white'
                        }`}
                      >
                        <span className="block text-[11px] font-bold uppercase">
                          {sch.day}
                        </span>
                        <span
                          className={`mt-0.5 block text-xs font-semibold ${
                            isSel ? 'text-teal-50' : 'text-slate-600'
                          }`}
                        >
                          {String(sch.start_time).slice(0, 5)} WITA
                        </span>
                      </Button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-500">Memuat slot jadwal dokter...</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="reschedule-date"
                className="text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                2. Pilih Tanggal Kunjungan Baru
              </Label>
              <Input
                id="reschedule-date"
                type="date"
                required
                min={todayStr}
                value={rescheduleDate}
                onChange={(e) => setRescheduleDate(e.target.value)}
                className="h-10 rounded-xl px-3.5 text-sm"
              />
              {rescheduleSelectedSlot && (
                <p className="text-xs text-slate-500">
                  Pastikan jatuh pada hari{' '}
                  <strong className="text-slate-800">
                    {rescheduleSelectedSlot.day}
                  </strong>
                  .
                  {rescheduleDate && (
                    <span
                      className={`ml-1 font-semibold ${
                        isRescheduleDayMismatch ? 'text-rose-600' : 'text-teal-700'
                      }`}
                    >
                      (Terpilih: Hari {rescheduleDayName})
                    </span>
                  )}
                </p>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={rescheduling}
                onClick={() => setRescheduleTarget(null)}
                className="h-9 rounded-xl text-xs font-semibold"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={rescheduling || Boolean(isRescheduleDayMismatch)}
                className="h-9 rounded-xl px-4 text-xs font-semibold"
              >
                {rescheduling ? 'Menyimpan...' : 'Simpan Jadwal Baru'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
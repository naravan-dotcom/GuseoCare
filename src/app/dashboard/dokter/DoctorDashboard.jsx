'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import StatusBadge from '@/components/StatusBadge';
import DashboardNav from '@/components/dashboard/DashboardNav';
import DashboardTopbar from '@/components/dashboard/DashboardTopbar';
import ScheduleManagementTab from '@/components/dokter/ScheduleManagementTab';
import { printMedicalRecordPDF } from '@/lib/printMedicalRecord';
import { formatDateID } from '@/lib/format';
import {
  countAppointments,
  filterAppointmentsByStatus,
  sortAppointments,
} from '@/lib/domain/appointments';
import { updateAppointmentAction } from '@/app/actions/appointments';
import { createMedicalRecordAction } from '@/app/actions/medicalRecords';
import DataPagination from '@/components/DataPagination';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { Textarea } from '@/components/ui/textarea';

const PAGE_SIZE = 10;

export default function DoctorDashboard({
  user,
  appointments,
  records,
  medicines,
  schedules,
  initialTab,
}) {
  const router = useRouter();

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

  const [activeTab, setActiveTab] = useState(initialTab || 'queue'); // 'queue' | 'records' | 'schedules'

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'approved' | 'history'
  const [queuePage, setQueuePage] = useState(1);
  const [recordsPage, setRecordsPage] = useState(1);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  // Modal Tolak Janji Temu
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');
  const [rejecting, setRejecting] = useState(false);

  // Modal Pemeriksaan & Input Rekam Medis
  const [examTarget, setExamTarget] = useState(null);
  const [diagnosis, setDiagnosis] = useState('');
  const [actionTaken, setActionTaken] = useState('');
  const [notes, setNotes] = useState('');
  const [prescriptionItems, setPrescriptionItems] = useState([]);
  const [examError, setExamError] = useState('');
  const [savingExam, setSavingExam] = useState(false);

  const sortedAppointments = useMemo(
    () => sortAppointments(appointments),
    [appointments]
  );

  const visibleAppointments = useMemo(
    () => filterAppointmentsByStatus(sortedAppointments, statusFilter),
    [sortedAppointments, statusFilter]
  );

  const appointmentCounts = useMemo(
    () => countAppointments(appointments),
    [appointments]
  );

  const queueTotalPages = Math.max(1, Math.ceil(visibleAppointments.length / PAGE_SIZE));
  const queueCurrentPage = Math.min(queuePage, queueTotalPages);
  const pagedAppointments = visibleAppointments.slice(
    (queueCurrentPage - 1) * PAGE_SIZE,
    queueCurrentPage * PAGE_SIZE
  );

  const recordsTotalPages = Math.max(1, Math.ceil(records.length / PAGE_SIZE));
  const recordsCurrentPage = Math.min(recordsPage, recordsTotalPages);
  const pagedRecords = records.slice(
    (recordsCurrentPage - 1) * PAGE_SIZE,
    recordsCurrentPage * PAGE_SIZE
  );

  useEffect(() => {
    setQueuePage(1);
  }, [statusFilter]);

  const pendingCount = appointmentCounts.pending;
  const approvedCount = appointmentCounts.approved;
  const doneCount = appointmentCounts.done;
  const historyCount = appointmentCounts.history;

  async function handleApprove(aptId) {
    setActionLoadingId(aptId);
    try {
      const result = await updateAppointmentAction(aptId, {
        status: 'approved',
      });

      if (result.ok) {
        refreshData();
      } else {
        alert(result.error || 'Gagal menyetujui janji temu.');
      }
    } finally {
      setActionLoadingId(null);
    }
  }

  function openRejectModal(apt) {
    setRejectTarget(apt);
    setRejectReason('');
    setRejectError('');
  }

  async function handleRejectSubmit(e) {
    e.preventDefault();
    if (!rejectTarget) return;
    if (!rejectReason.trim()) {
      setRejectError('Alasan penolakan wajib diisi.');
      return;
    }

    setRejecting(true);
    setRejectError('');
    try {
      const result = await updateAppointmentAction(rejectTarget.apt_id, {
        status: 'rejected',
        rejection_reason: rejectReason.trim(),
      });

      if (!result.ok) {
        setRejectError(result.error || 'Gagal menolak janji temu.');
        return;
      }

      setRejectTarget(null);
      refreshData();
    } catch {
      setRejectError('Terjadi kesalahan.');
    } finally {
      setRejecting(false);
    }
  }

  function openExamModal(apt) {
    setExamTarget(apt);
    setDiagnosis('');
    setActionTaken('');
    setNotes('');
    setPrescriptionItems([]);
    setExamError('');
  }

  function addMedicineRow() {
    setPrescriptionItems((prev) => [...prev, { med_id: '', quantity: 1 }]);
  }

  function updateMedicineRow(index, field, value) {
    setPrescriptionItems((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  }

  function removeMedicineRow(index) {
    setPrescriptionItems((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleExamSubmit(e) {
    e.preventDefault();
    if (!examTarget) return;
    setExamError('');

    if (!diagnosis.trim() || !actionTaken.trim()) {
      setExamError('Diagnosis medis dan tindakan klinis wajib diisi.');
      return;
    }

    const cleanedItems = prescriptionItems
      .filter((item) => item.med_id)
      .map((item) => ({
        med_id: Number(item.med_id),
        quantity: Number(item.quantity),
      }));

    if (cleanedItems.some((item) => !item.quantity || item.quantity <= 0)) {
      setExamError('Jumlah setiap obat yang diresepkan minimal 1 unit.');
      return;
    }

    setSavingExam(true);
    try {
      const result = await createMedicalRecordAction({
        apt_id: Number(examTarget.apt_id),
        diagnosis: diagnosis.trim(),
        action: actionTaken.trim(),
        notes: notes.trim() || null,
        items: cleanedItems,
      });

      if (!result.ok) {
        setExamError(result.error || 'Gagal menyimpan rekam medis.');
        return;
      }

      setExamTarget(null);
      refreshData();
    } catch {
      setExamError('Terjadi kesalahan saat menyimpan rekam medis.');
    } finally {
      setSavingExam(false);
    }
  }

  const tabs = [
    {
      id: 'queue',
      label: 'Antrean & Konfirmasi',
      count: appointments.length,
    },
    {
      id: 'records',
      label: 'Riwayat Pemeriksaan',
      count: records.length,
    },
    {
      id: 'schedules',
      label: 'Jadwal Praktik Saya',
      count: schedules.length,
    },
  ];

  return (
    <SidebarProvider
      defaultOpen
      className="h-svh overflow-hidden bg-slate-50 text-slate-900"
      style={{ '--sidebar-width': '18rem', '--sidebar-width-icon': '4.5rem' }}
    >
      <DashboardNav
        user={user}
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={changeTab}
      />

      <SidebarInset className="h-svh min-w-0 overflow-hidden bg-slate-50">
        <DashboardTopbar tabs={tabs} activeTab={activeTab} />

        <div className="min-h-0 flex-1 overflow-y-auto">
      {/* Header Portal Dokter */}
      <section className="border-b border-slate-800 bg-slate-900 py-10 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-teal-400">
                Portal Praktik Dokter
              </p>
              <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Selamat Bertugas, {user?.name}
              </h1>
              <p className="mt-1 text-sm text-slate-300">
                Konfirmasi pengajuan janji temu, lakukan pemeriksaan klinis, atur
                jadwal praktik, dan terbitkan resep obat ke instalasi farmasi.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:flex">
              <div className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-3">
                <span className="block text-xs font-medium text-slate-400">
                  Menunggu
                </span>
                <span className="mt-0.5 block text-2xl font-bold text-amber-400">
                  {pendingCount}
                </span>
              </div>
              <div className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-3">
                <span className="block text-xs font-medium text-slate-400">
                  Siap Diperiksa
                </span>
                <span className="mt-0.5 block text-2xl font-bold text-sky-400">
                  {approvedCount}
                </span>
              </div>
              <div className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-3">
                <span className="block text-xs font-medium text-slate-400">
                  Selesai
                </span>
                <span className="mt-0.5 block text-2xl font-bold text-teal-400">
                  {doneCount}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pb-10 pt-6 sm:px-6 lg:px-8">
        {/* TAB 1: ANTREAN & KONFIRMASI */}
        {activeTab === 'queue' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Daftar Antrean Pasien
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Setujui jadwal masuk, lalu klik &ldquo;Periksa &amp; Input Rekam Medis&rdquo;
                saat pasien hadir berkonsultasi.
              </p>
            </div>

            {/* Filter Pill Status */}
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'all', label: `Semua (${appointments.length})` },
                { id: 'pending', label: `Menunggu Konfirmasi (${pendingCount})` },
                { id: 'approved', label: `Siap Diperiksa (${approvedCount})` },
                { id: 'history', label: `Selesai / Batal (${historyCount})` },
              ].map((pill) => {
                const isPillActive = statusFilter === pill.id;
                return (
                  <Button
                    key={pill.id}
                    type="button"
                    variant={isPillActive ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setStatusFilter(pill.id)}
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
              <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center text-sm text-slate-500">
                Tidak ada antrean pasien pada kategori ini.
              </div>
            ) : (
              <div className="grid gap-4">
                {pagedAppointments.map((apt) => (
                  <div
                    key={apt.apt_id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 md:flex-row md:items-center"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                          #{apt.apt_id}
                        </span>
                        <StatusBadge status={apt.status} />
                      </div>

                      <h3 className="text-lg font-bold text-slate-900">
                        Pasien: {apt.patient_name}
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

                    {/* Tombol Aksi Dokter */}
                    <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                      {apt.status === 'pending' && (
                        <>
                          <Button
                            size="sm"
                            disabled={actionLoadingId === apt.apt_id}
                            onClick={() => handleApprove(apt.apt_id)}
                            className="h-9 rounded-xl px-4 text-xs font-semibold"
                          >
                            {actionLoadingId === apt.apt_id
                              ? 'Memproses...'
                              : 'Setujui Jadwal'}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={actionLoadingId === apt.apt_id}
                            onClick={() => openRejectModal(apt)}
                            className="h-9 rounded-xl border-rose-300 text-xs font-semibold text-rose-700 hover:bg-rose-50 hover:text-rose-700"
                          >
                            Tolak
                          </Button>
                        </>
                      )}

                      {apt.status === 'approved' && (
                        <Button
                          size="sm"
                          onClick={() => openExamModal(apt)}
                          className="h-9 rounded-xl bg-slate-900 px-4 text-xs font-semibold hover:bg-slate-800"
                        >
                          Periksa &amp; Input Rekam Medis
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <DataPagination
              page={queueCurrentPage}
              totalPages={queueTotalPages}
              onPageChange={setQueuePage}
              totalItems={visibleAppointments.length}
              pageSize={PAGE_SIZE}
            />
          </div>
        )}

        {/* TAB 2: RIWAYAT PEMERIKSAAN */}
        {activeTab === 'records' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Riwayat Rekam Medis Pasien
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Daftar hasil pemeriksaan dan resep obat yang telah Anda terbitkan.
              </p>
            </div>

            {records.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center text-sm text-slate-500">
                Belum ada riwayat pemeriksaan yang tercatat.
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
                          Janji #{rec.apt_id} • {formatDateID(rec.booking_date)}
                        </span>
                        <h3 className="mt-1 text-lg font-bold text-slate-900">
                          Pasien: {rec.patient_name}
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
                              doctorName: user?.name,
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
                          Catatan &amp; Anjuran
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
                          <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-700">
                            Resep Obat Diterbitkan (No. Resep #{rec.prs_id})
                          </h4>
                          <div className="overflow-x-auto rounded-xl border border-slate-200">
                            <table className="w-full text-left text-sm">
                              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                                <tr>
                                  <th className="px-4 py-2.5">Nama Obat</th>
                                  <th className="px-4 py-2.5">Kategori</th>
                                  <th className="px-4 py-2.5">Jumlah</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-200">
                                {rec.prescription_items.map((item, idx) => (
                                  <tr key={item.prsi_id || idx}>
                                    <td className="px-4 py-3 font-semibold text-slate-900">
                                      {item.medicine_name}
                                    </td>
                                    <td className="px-4 py-3 capitalize text-slate-700">
                                      {item.medicine_type}
                                    </td>
                                    <td className="px-4 py-3 font-medium text-slate-800">
                                      {item.quantity} unit
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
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

        {/* TAB 3: JADWAL PRAKTIK SAYA */}
        {activeTab === 'schedules' && (
          <ScheduleManagementTab
            schedules={schedules}
            onRefresh={refreshData}
          />
        )}
        </div>
      </div>
      </SidebarInset>

      {/* MODAL TOLAK JANJI TEMU */}
      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => {
          if (!open && !rejecting) setRejectTarget(null);
        }}
      >
        <DialogContent className="max-w-md sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Tolak Janji Temu #{rejectTarget?.apt_id}</DialogTitle>
            <DialogDescription>
              Pasien:{' '}
              <strong className="text-slate-800">{rejectTarget?.patient_name}</strong>{' '}
              - {formatDateID(rejectTarget?.booking_date || rejectTarget?.apt_date)}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleRejectSubmit} className="space-y-4">
            {rejectError && (
              <Alert
                variant="destructive"
                className="border-rose-200 bg-rose-50 text-rose-800"
              >
                <AlertDescription className="text-rose-800">
                  {rejectError}
                </AlertDescription>
              </Alert>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="doctor-reject-reason" className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                Alasan Penolakan <span className="text-rose-600">*</span>
              </Label>
              <Textarea
                id="doctor-reject-reason"
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Contoh: Jadwal dokter dialihkan untuk tindakan operasi darurat..."
                className="min-h-24 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={rejecting}
                onClick={() => setRejectTarget(null)}
                className="h-9 rounded-xl text-xs font-semibold"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={rejecting}
                className="h-9 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700"
              >
                {rejecting ? 'Mengirim...' : 'Konfirmasi Penolakan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL PEMERIKSAAN & INPUT REKAM MEDIS + RESEP */}
      <Dialog
        open={Boolean(examTarget)}
        onOpenChange={(open) => {
          if (!open && !savingExam) setExamTarget(null);
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <span className="text-xs font-semibold uppercase tracking-wider text-teal-700">
              Pemeriksaan Klinis • Janji #{examTarget?.apt_id}
            </span>
            <DialogTitle>Pasien: {examTarget?.patient_name}</DialogTitle>
            <DialogDescription>
              <strong>Keluhan:</strong> {examTarget?.complaint}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleExamSubmit} className="space-y-4">
            {examError && (
              <Alert
                variant="destructive"
                className="border-rose-200 bg-rose-50 text-rose-800"
              >
                <AlertDescription className="text-rose-800">
                  {examError}
                </AlertDescription>
              </Alert>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="exam-diagnosis" className="text-sm font-medium text-slate-700">
                Diagnosis Medis <span className="text-rose-600">*</span>
              </Label>
              <Input
                id="exam-diagnosis"
                type="text"
                required
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                placeholder="Contoh: ISPA Akut / Hipertensi Derajat 1"
                className="h-10 rounded-xl px-3.5 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="exam-action" className="text-sm font-medium text-slate-700">
                Tindakan Klinis <span className="text-rose-600">*</span>
              </Label>
              <Textarea
                id="exam-action"
                rows={2}
                required
                value={actionTaken}
                onChange={(e) => setActionTaken(e.target.value)}
                placeholder="Contoh: Pemeriksaan fisik, pengukuran tekanan darah, dan pemberian terapi oral"
                className="min-h-20 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="exam-notes" className="text-sm font-medium text-slate-700">
                Catatan &amp; Anjuran Dokter (Opsional)
              </Label>
              <Textarea
                id="exam-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Istirahat cukup, minum air hangat, kontrol kembali dalam 5 hari"
                className="min-h-20 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            {/* Resep Obat Dinamis */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Resep Obat Farmasi (Opsional)
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Tambahkan obat jika pasien memerlukan penebusan resep di farmasi.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addMedicineRow}
                  className="h-8 rounded-lg border-teal-600 text-xs font-semibold text-teal-700 hover:bg-teal-50"
                >
                  + Tambah Obat
                </Button>
              </div>

              {prescriptionItems.length > 0 && (
                <div className="mt-3 space-y-2.5">
                  {prescriptionItems.map((row, idx) => (
                    <div key={idx} className="flex flex-col gap-2 sm:flex-row">
                      <Select
                        value={row.med_id ? String(row.med_id) : ''}
                        onValueChange={(value) =>
                          updateMedicineRow(idx, 'med_id', value)
                        }
                      >
                        <SelectTrigger className="h-9 flex-1 rounded-lg text-xs">
                          <SelectValue placeholder="Pilih obat" />
                        </SelectTrigger>
                        <SelectContent>
                          {medicines.map((med) => (
                            <SelectItem key={med.med_id} value={String(med.med_id)}>
                              {med.name} ({med.type}) — Stok: {med.stock}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          min={1}
                          required
                          value={row.quantity}
                          onChange={(e) =>
                            updateMedicineRow(idx, 'quantity', e.target.value)
                          }
                          placeholder="Qty"
                          className="h-9 w-20 rounded-lg text-xs"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeMedicineRow(idx)}
                          className="h-9 rounded-lg border border-rose-200 bg-white px-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        >
                          Hapus
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={savingExam}
                onClick={() => setExamTarget(null)}
                className="h-9 rounded-xl text-xs font-semibold"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={savingExam}
                className="h-9 rounded-xl px-5 text-xs font-semibold"
              >
                {savingExam
                  ? 'Menyimpan...'
                  : 'Simpan Rekam Medis & Selesaikan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
}
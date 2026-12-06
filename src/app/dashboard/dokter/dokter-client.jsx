'use client';

import { useMemo, useState } from 'react';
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
import { createMedicalRecordAction, updateAppointmentAction } from './action';
import DataPagination from '@/components/DataPagination';
import EmptyState from '@/components/shared/EmptyState';
import FeedbackAlert from '@/components/shared/FeedbackAlert';
import FilterPills from '@/components/shared/FilterPills';
import FormError from '@/components/shared/FormError';
import MedicalRecordCard from '@/components/shared/MedicalRecordCard';
import PortalHeader from '@/components/shared/PortalHeader';
import RejectAppointmentModal from '@/components/shared/RejectAppointmentModal';
import { useDashboardTab } from '@/hooks/useDashboardTab';
import { usePagination } from '@/hooks/usePagination';
import { PAGE_SIZE } from '@/lib/constants';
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

  const { activeTab, changeTab } = useDashboardTab(initialTab, 'queue');

  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'approved' | 'history'
  const [feedback, setFeedback] = useState({ type: '', message: '' });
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

  const {
    page: queueCurrentPage,
    totalPages: queueTotalPages,
    pageItems: pagedAppointments,
    setPage: setQueuePage,
  } = usePagination(visibleAppointments, { resetKey: statusFilter });

  const {
    page: recordsCurrentPage,
    totalPages: recordsTotalPages,
    pageItems: pagedRecords,
    setPage: setRecordsPage,
  } = usePagination(records);

  const pendingCount = appointmentCounts.pending;
  const approvedCount = appointmentCounts.approved;
  const doneCount = appointmentCounts.done;
  const historyCount = appointmentCounts.history;

  async function handleApprove(aptId) {
    setActionLoadingId(aptId);
    setFeedback({ type: '', message: '' });
    try {
      const result = await updateAppointmentAction(aptId, {
        status: 'approved',
      });

      if (result.ok) {
        refreshData();
      } else {
        setFeedback({
          type: 'error',
          message: result.error || 'Gagal menyetujui janji temu.',
        });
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
      <PortalHeader
        eyebrow="Portal Praktik Dokter"
        title={`Selamat Bertugas, ${user?.name ?? ''}`}
        description="Konfirmasi pengajuan janji temu, lakukan pemeriksaan klinis, atur jadwal praktik, dan terbitkan resep obat ke instalasi farmasi."
        stats={[
          { label: 'Menunggu', value: pendingCount, valueClassName: 'text-amber-400' },
          {
            label: 'Siap Diperiksa',
            value: approvedCount,
            valueClassName: 'text-sky-400',
          },
          { label: 'Selesai', value: doneCount, valueClassName: 'text-teal-400' },
        ]}
      />

      <div className="mx-auto max-w-7xl px-4 pb-10 pt-6 sm:px-6 lg:px-8">
        <FeedbackAlert feedback={feedback} className="mb-4" />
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
            <FilterPills
              value={statusFilter}
              onChange={setStatusFilter}
              items={[
                { id: 'all', label: `Semua (${appointments.length})` },
                { id: 'pending', label: `Menunggu Konfirmasi (${pendingCount})` },
                { id: 'approved', label: `Siap Diperiksa (${approvedCount})` },
                { id: 'history', label: `Selesai / Batal (${historyCount})` },
              ]}
            />

            {visibleAppointments.length === 0 ? (
              <EmptyState>Tidak ada antrean pasien pada kategori ini.</EmptyState>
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
                        Jadwal: {formatDateID(apt.booking_date)} • Pukul{' '}
                        {String(apt.start_time).slice(0, 5)} WITA ({apt.duration} menit)
                      </p>

                      <p className="text-sm text-slate-600">
                        <span className="font-semibold text-slate-800">Keluhan:</span>{' '}
                        {apt.complaint}
                      </p>

                      {apt.status === 'rejected' &&
                        apt.rejection_reason && (
                          <div className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-800">
                            <strong>Alasan Penolakan:</strong>{' '}
                            {apt.rejection_reason}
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
              <EmptyState>
                Belum ada riwayat pemeriksaan yang tercatat.
              </EmptyState>
            ) : (
              <div className="grid gap-6">
                {pagedRecords.map((rec) => (
                  <MedicalRecordCard
                    key={rec.mr_id}
                    record={rec}
                    eyebrow={`Janji #${rec.apt_id} • ${formatDateID(rec.booking_date)}`}
                    title={`Pasien: ${rec.patient_name}`}
                    onPrint={() =>
                      printMedicalRecordPDF(rec, { doctorName: user?.name })
                    }
                  />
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
      <RejectAppointmentModal
        open={Boolean(rejectTarget)}
        textareaId="doctor-reject-reason"
        title={`Tolak Janji Temu #${rejectTarget?.apt_id ?? ''}`}
        description={
          <>
            Pasien:{' '}
            <strong className="text-slate-800">{rejectTarget?.patient_name}</strong>{' '}
            - {formatDateID(rejectTarget?.booking_date)}
          </>
        }
        reason={rejectReason}
        error={rejectError}
        submitting={rejecting}
        onReasonChange={setRejectReason}
        onCancel={() => setRejectTarget(null)}
        onSubmit={handleRejectSubmit}
      />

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
            <FormError message={examError} />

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

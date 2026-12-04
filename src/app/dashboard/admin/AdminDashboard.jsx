'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import StatusBadge from '@/components/StatusBadge';
import DashboardNav from '@/components/dashboard/DashboardNav';
import DashboardTopbar from '@/components/dashboard/DashboardTopbar';
import ConfirmModal from '@/components/ConfirmModal';
import DataPagination from '@/components/DataPagination';
import UserManagementTab from '@/components/admin/UserManagementTab';
import PoliManagementTab from '@/components/admin/PoliManagementTab';
import AnalyticsReportTab from '@/components/admin/AnalyticsReportTab';
import { formatDateID } from '@/lib/format';
import { filterAppointmentsByStatus } from '@/lib/domain/appointments';
import { updatePrescriptionStatusAction } from '@/app/actions/prescriptions';
import {
  createMedicineAction,
  deleteMedicineAction,
  updateMedicineAction,
} from '@/app/actions/medicines';
import { updateAppointmentAction } from '@/app/actions/appointments';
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
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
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

export default function AdminDashboard({
  user,
  prescriptions,
  medicines,
  appointments,
  users,
  polis,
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

  const [activeTab, setActiveTab] = useState(initialTab || 'prescriptions');

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  // Filter states
  const [prsFilter, setPrsFilter] = useState('all');
  const [prsPage, setPrsPage] = useState(1);
  const [aptFilter, setAptFilter] = useState('all');
  const [aptPage, setAptPage] = useState(1);
  const [medSearch, setMedSearch] = useState('');
  const [medStockFilter, setMedStockFilter] = useState('all');
  const [medSort, setMedSort] = useState('name-asc');
  const [medPage, setMedPage] = useState(1);

  // Action states Resep
  const [processingPrsId, setProcessingPrsId] = useState(null);
  const [prsFeedback, setPrsFeedback] = useState({ type: '', message: '' });

  // Action states Obat
  const [medFeedback, setMedFeedback] = useState({ type: '', message: '' });
  const [medModalOpen, setMedModalOpen] = useState(false);
  const [editingMed, setEditingMed] = useState(null);
  const [medName, setMedName] = useState('');
  const [medDesc, setMedDesc] = useState('');
  const [medType, setMedType] = useState('biasa');
  const [medStock, setMedStock] = useState(0);
  const [medError, setMedError] = useState('');
  const [savingMed, setSavingMed] = useState(false);
  const [deleteMedTarget, setDeleteMedTarget] = useState(null);
  const [deletingMedId, setDeletingMedId] = useState(null);

  // Action states Janji Temu (Approve / Reject Admin)
  const [aptFeedback, setAptFeedback] = useState({ type: '', message: '' });
  const [processingAptId, setProcessingAptId] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');
  const [rejecting, setRejecting] = useState(false);

  // Statistik Header
  const waitingPrsCount = prescriptions.filter(
    (p) => p.status === 'menunggu diproses'
  ).length;
  const readyPrsCount = prescriptions.filter(
    (p) => p.status === 'siap diambil'
  ).length;
  const completedPrsCount = prescriptions.filter(
    (p) => p.status === 'sudah diambil'
  ).length;
  const pendingAptCount = appointments.filter(
    (a) => a.status === 'pending'
  ).length;
  const availableMedCount = medicines.filter((m) => Number(m.stock) > 0).length;
  const lowStockCount = medicines.filter(
    (m) => Number(m.stock) > 0 && Number(m.stock) <= 10
  ).length;
  const emptyMedCount = medicines.filter((m) => Number(m.stock) === 0).length;

  // Filter Resep
  const visiblePrescriptions = useMemo(() => {
    if (prsFilter === 'all') return prescriptions;
    return prescriptions.filter((p) => p.status === prsFilter);
  }, [prescriptions, prsFilter]);

  // Filter Obat (Pencarian + Status Stok)
  const visibleMedicines = useMemo(() => {
  const q = medSearch.trim().toLowerCase();
  const filtered = medicines.filter((m) => {
    const stock = Number(m.stock);
    if (medStockFilter === 'available' && stock <= 0) return false;
    if (medStockFilter === 'low' && (stock <= 0 || stock > 10)) return false;
    if (medStockFilter === 'empty' && stock !== 0) return false;

    if (q) {
      return (
        m.name.toLowerCase().includes(q) ||
        String(m.desc || '').toLowerCase().includes(q) ||
        String(m.type || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (medSort === 'name-asc') {
      return String(a.name || '').localeCompare(String(b.name || ''), 'id');
    }
    if (medSort === 'name-desc') {
      return String(b.name || '').localeCompare(String(a.name || ''), 'id');
    }
    if (medSort === 'stock-asc') {
      return Number(a.stock) - Number(b.stock);
    }
    return Number(b.stock) - Number(a.stock);
  });
}, [medicines, medSearch, medStockFilter, medSort]);

  const visibleAppointments = useMemo(
    () => filterAppointmentsByStatus(appointments, aptFilter),
    [appointments, aptFilter]
  );

  const prsTotalPages = Math.max(1, Math.ceil(visiblePrescriptions.length / PAGE_SIZE));
  const prsCurrentPage = Math.min(prsPage, prsTotalPages);
  const pagedPrescriptions = visiblePrescriptions.slice(
    (prsCurrentPage - 1) * PAGE_SIZE,
    prsCurrentPage * PAGE_SIZE
  );

  const medTotalPages = Math.max(1, Math.ceil(visibleMedicines.length / PAGE_SIZE));
  const medCurrentPage = Math.min(medPage, medTotalPages);
  const pagedMedicines = visibleMedicines.slice(
    (medCurrentPage - 1) * PAGE_SIZE,
    medCurrentPage * PAGE_SIZE
  );

  const aptTotalPages = Math.max(1, Math.ceil(visibleAppointments.length / PAGE_SIZE));
  const aptCurrentPage = Math.min(aptPage, aptTotalPages);
  const pagedAppointments = visibleAppointments.slice(
    (aptCurrentPage - 1) * PAGE_SIZE,
    aptCurrentPage * PAGE_SIZE
  );

  useEffect(() => {
    setPrsPage(1);
  }, [prsFilter]);

  useEffect(() => {
    setAptPage(1);
  }, [aptFilter]);

  useEffect(() => {
    setMedPage(1);
  }, [medSearch, medStockFilter, medSort]);

  // Handler Update Status Resep Farmasi
  async function handleUpdatePrescriptionStatus(prsId, nextStatus) {
    setProcessingPrsId(prsId);
    setPrsFeedback({ type: '', message: '' });
    try {
      const result = await updatePrescriptionStatusAction(prsId, nextStatus);
      if (!result.ok) {
        setPrsFeedback({
          type: 'error',
          message: result.error || 'Gagal memperbarui status resep.',
        });
        return;
      }

      setPrsFeedback({
        type: 'success',
        message:
          result.message ||
          `Resep #${prsId} berhasil diubah menjadi "${nextStatus}".`,
      });
      refreshData();
    } catch {
      setPrsFeedback({
        type: 'error',
        message: 'Terjadi kesalahan saat memproses resep.',
      });
    } finally {
      setProcessingPrsId(null);
    }
  }

  // Modal Obat Handlers
  function openAddMedicineModal() {
    setEditingMed(null);
    setMedName('');
    setMedDesc('');
    setMedType('biasa');
    setMedStock(10);
    setMedError('');
    setMedModalOpen(true);
  }

  function openEditMedicineModal(med) {
    setEditingMed(med);
    setMedName(med.name || '');
    setMedDesc(med.desc || '');
    setMedType(med.type || 'biasa');
    setMedStock(Number(med.stock ?? 0));
    setMedError('');
    setMedModalOpen(true);
  }

  async function handleSaveMedicine(e) {
    e.preventDefault();
    setMedError('');

    if (!medName.trim()) {
      setMedError('Nama obat wajib diisi.');
      return;
    }

    const numericStock = Number(medStock);
    if (Number.isNaN(numericStock) || numericStock < 0) {
      setMedError('Stok obat harus berupa angka minimal 0.');
      return;
    }

    setSavingMed(true);
    try {
      const payload = {
        name: medName.trim(),
        desc: medDesc.trim() || null,
        type: medType,
        stock: numericStock,
      };
      const result = editingMed
        ? await updateMedicineAction(editingMed.med_id, payload)
        : await createMedicineAction(payload);

      if (!result.ok) {
        setMedError(result.error || 'Gagal menyimpan data obat.');
        return;
      }

      setMedModalOpen(false);
      setMedFeedback({
        type: 'success',
        message: result.message || 'Data obat berhasil disimpan.',
      });
      refreshData();
    } catch {
      setMedError('Terjadi kesalahan saat menyimpan obat.');
    } finally {
      setSavingMed(false);
    }
  }

  async function handleConfirmDeleteMedicine() {
    if (!deleteMedTarget) return;
    setDeletingMedId(deleteMedTarget.med_id);
    setMedFeedback({ type: '', message: '' });
    try {
      const result = await deleteMedicineAction(deleteMedTarget.med_id);
      if (!result.ok) {
        setMedFeedback({
          type: 'error',
          message: result.error || 'Gagal menghapus obat.',
        });
        return;
      }
      setMedFeedback({
        type: 'success',
        message: result.message || 'Obat berhasil dihapus.',
      });
      refreshData();
    } catch {
      setMedFeedback({ type: 'error', message: 'Terjadi kesalahan.' });
    } finally {
      setDeletingMedId(null);
      setDeleteMedTarget(null);
    }
  }

  // Handler Approve / Reject Janji Temu oleh Admin
  async function handleApproveAppointment(aptId) {
    setProcessingAptId(aptId);
    setAptFeedback({ type: '', message: '' });
    try {
      const result = await updateAppointmentAction(aptId, {
        status: 'approved',
      });
      if (!result.ok) {
        setAptFeedback({
          type: 'error',
          message: result.error || 'Gagal menyetujui janji temu.',
        });
        return;
      }
      setAptFeedback({
        type: 'success',
        message: `Janji temu #${aptId} berhasil disetujui.`,
      });
      refreshData();
    } catch {
      setAptFeedback({ type: 'error', message: 'Terjadi kesalahan.' });
    } finally {
      setProcessingAptId(null);
    }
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
      setAptFeedback({
        type: 'success',
        message: `Janji temu #${rejectTarget.apt_id} berhasil ditolak.`,
      });
      setRejectTarget(null);
      refreshData();
    } catch {
      setRejectError('Terjadi kesalahan.');
    } finally {
      setRejecting(false);
    }
  }

  const tabs = [
    {
      id: 'prescriptions',
      label: 'Antrean Resep Farmasi',
      count: prescriptions.length,
    },
    {
      id: 'medicines',
      label: 'Manajemen Stok Obat',
      count: medicines.length,
    },
    {
      id: 'appointments',
      label: 'Verifikasi & Monitoring Janji',
      count: appointments.length,
    },
    {
      id: 'users',
      label: 'Manajemen Pengguna',
      count: users.length,
    },
    {
      id: 'polis',
      label: 'Manajemen Poli',
      count: polis.length,
    },
    {
      id: 'analytics',
      label: 'Laporan & Analitik',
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

        {/* Konten Utama */}
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-7xl px-4 pb-10 pt-6 sm:px-6 lg:px-8">
        {/* TAB 1: ANTREAN RESEP FARMASI */}
        {activeTab === 'prescriptions' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Antrean Penyiapan Resep Farmasi
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Stok obat akan otomatis terpotong saat resep diproses dari
                &ldquo;Menunggu Diproses&rdquo; menjadi &ldquo;Siap Diambil&rdquo;.
              </p>
            </div>

            {prsFeedback.message && (
              <Alert
                variant={prsFeedback.type === 'error' ? 'destructive' : 'default'}
                className={
                  prsFeedback.type === 'error'
                    ? 'border-rose-200 bg-rose-50 text-rose-800'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                }
              >
                <AlertDescription
                  className={
                    prsFeedback.type === 'error'
                      ? 'text-rose-800'
                      : 'text-emerald-800'
                  }
                >
                  {prsFeedback.message}
                </AlertDescription>
              </Alert>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'all', label: `Semua (${prescriptions.length})` },
                {
                  id: 'menunggu diproses',
                  label: `Menunggu Diproses (${waitingPrsCount})`,
                },
                { id: 'siap diambil', label: `Siap Diambil (${readyPrsCount})` },
                {
                  id: 'sudah diambil',
                  label: `Sudah Diambil (${completedPrsCount})`,
                },
              ].map((pill) => (
                <Button
                  key={pill.id}
                  type="button"
                  variant={prsFilter === pill.id ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setPrsFilter(pill.id)}
                  className={`h-8 rounded-full px-3.5 text-xs font-semibold ${
                    prsFilter === pill.id
                      ? ''
                      : 'border-slate-300 text-slate-600 hover:border-slate-400 hover:text-slate-900'
                  }`}
                >
                  {pill.label}
                </Button>
              ))}
            </div>

            {visiblePrescriptions.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center text-sm text-slate-500">
                Tidak ada data resep pada kategori ini.
              </div>
            ) : (
              <div className="grid gap-5">
                {pagedPrescriptions.map((prs) => {
                  const hasStockIssue =
                    prs.status === 'menunggu diproses' &&
                    Array.isArray(prs.items) &&
                    prs.items.some(
                      (item) => Number(item.current_stock) < Number(item.quantity)
                    );

                  return (
                    <div
                      key={prs.prs_id}
                      className="rounded-2xl border border-slate-200 bg-white p-6"
                    >
                      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 md:flex-row md:items-center">
                        <div>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                              Resep #{prs.prs_id}
                            </span>
                            <StatusBadge status={prs.status} />
                          </div>
                          <h3 className="mt-2 text-lg font-bold text-slate-900">
                            Pasien: {prs.patient_name}
                          </h3>
                          <p className="text-xs text-slate-600">
                            Dokter: <strong>{prs.doctor_name}</strong> • Diagnosis:{' '}
                            <strong>{prs.diagnosis}</strong>
                          </p>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                          {prs.status === 'menunggu diproses' && (
                            <Button
                              type="button"
                              size="sm"
                              disabled={processingPrsId === prs.prs_id}
                              onClick={() =>
                                handleUpdatePrescriptionStatus(
                                  prs.prs_id,
                                  'siap diambil'
                                )
                              }
                              className="h-9 rounded-xl px-4 text-xs font-semibold"
                            >
                              {processingPrsId === prs.prs_id
                                ? 'Memproses...'
                                : 'Proses & Siapkan Obat'}
                            </Button>
                          )}

                          {prs.status === 'siap diambil' && (
                            <Button
                              type="button"
                              size="sm"
                              disabled={processingPrsId === prs.prs_id}
                              onClick={() =>
                                handleUpdatePrescriptionStatus(
                                  prs.prs_id,
                                  'sudah diambil'
                                )
                              }
                              className="h-9 rounded-xl bg-slate-900 px-4 text-xs font-semibold hover:bg-slate-800"
                            >
                              {processingPrsId === prs.prs_id
                                ? 'Memproses...'
                                : 'Tandai Sudah Diambil'}
                            </Button>
                          )}
                        </div>
                      </div>

                      {hasStockIssue && (
                        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                          <strong>Perhatian:</strong> Salah satu obat pada resep ini
                          memiliki stok lebih sedikit dari jumlah permintaan. Lakukan
                          restok di tab <strong>Manajemen Stok Obat</strong> terlebih
                          dahulu.
                        </div>
                      )}

                      {Array.isArray(prs.items) && prs.items.length > 0 && (
                        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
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
                                  Jumlah Resep
                                </TableHead>
                                <TableHead className="px-4 py-2.5 text-xs font-semibold uppercase text-slate-600">
                                  Stok Gudang
                                </TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {prs.items.map((item, idx) => {
                                const insufficient =
                                  prs.status === 'menunggu diproses' &&
                                  Number(item.current_stock) < Number(item.quantity);
                                return (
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
                                    <TableCell
                                      className={`px-4 py-3 font-semibold ${
                                        insufficient
                                          ? 'text-rose-600'
                                          : 'text-slate-700'
                                      }`}
                                    >
                                      {item.current_stock} unit
                                      {insufficient && ' (Kurang)'}
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            <DataPagination
              page={prsCurrentPage}
              totalPages={prsTotalPages}
              onPageChange={setPrsPage}
              totalItems={visiblePrescriptions.length}
              pageSize={PAGE_SIZE}
            />
          </div>
        )}

        {/* TAB 2: MANAJEMEN STOK OBAT */}
        {activeTab === 'medicines' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Inventaris &amp; Stok Obat Farmasi
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Tambah katalog obat baru, perbarui stok, atau hapus obat yang sudah
                  tidak digunakan.
                </p>
              </div>
              <Button
                onClick={openAddMedicineModal}
                className="h-9 rounded-xl px-4 text-xs font-semibold"
              >
                + Tambah Obat Baru
              </Button>
            </div>

            {medFeedback.message && (
              <Alert
                variant={medFeedback.type === 'error' ? 'destructive' : 'default'}
                className={
                  medFeedback.type === 'error'
                    ? 'border-rose-200 bg-rose-50 text-rose-800'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                }
              >
                <AlertDescription
                  className={
                    medFeedback.type === 'error'
                      ? 'text-rose-800'
                      : 'text-emerald-800'
                  }
                >
                  {medFeedback.message}
                </AlertDescription>
              </Alert>
            )}

            {/* Filter Status Stok & Pencarian */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'all', label: `Semua (${medicines.length})` },
                  { id: 'available', label: `Tersedia (${availableMedCount})` },
                  { id: 'low', label: `Stok Menipis (${lowStockCount})` },
                  { id: 'empty', label: `Stok Habis (${emptyMedCount})` },
                ].map((pill) => (
                  <Button
                    key={pill.id}
                    type="button"
                    variant={medStockFilter === pill.id ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setMedStockFilter(pill.id)}
                    className={`h-8 rounded-full px-3.5 text-xs font-semibold ${
                      medStockFilter === pill.id
                        ? ''
                        : 'border-slate-300 text-slate-600 hover:border-slate-400 hover:text-slate-900'
                    }`}
                  >
                    {pill.label}
                  </Button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap">
                <Input
                  type="text"
                  value={medSearch}
                  onChange={(e) => setMedSearch(e.target.value)}
                  placeholder="Cari nama obat, deskripsi, atau kategori..."
                  className="h-9 w-64 rounded-xl px-4 text-xs"
                />
                <Select value={medSort} onValueChange={setMedSort}>
                  <SelectTrigger className="h-9 w-auto shrink-0 rounded-xl px-3 text-xs font-medium">
                    <SelectValue placeholder="Urutkan" />
                  </SelectTrigger>
                  <SelectContent align="end">
                    <SelectItem value="name-asc">Urutkan: Nama A–Z</SelectItem>
                    <SelectItem value="name-desc">Urutkan: Nama Z–A</SelectItem>
                    <SelectItem value="stock-asc">Urutkan: Stok Terendah</SelectItem>
                    <SelectItem value="stock-desc">Urutkan: Stok Tertinggi</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow className="border-slate-200 hover:bg-transparent">
                    <TableHead className="px-5 py-3.5 text-xs font-semibold uppercase text-slate-600">Nama Obat</TableHead>
                    <TableHead className="px-5 py-3.5 text-xs font-semibold uppercase text-slate-600">Deskripsi</TableHead>
                    <TableHead className="px-5 py-3.5 text-xs font-semibold uppercase text-slate-600">Kategori</TableHead>
                    <TableHead className="px-5 py-3.5 text-xs font-semibold uppercase text-slate-600">Stok</TableHead>
                    <TableHead className="px-5 py-3.5 text-right text-xs font-semibold uppercase text-slate-600">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleMedicines.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="px-5 py-10 text-center text-sm text-slate-500"
                      >
                        Data obat tidak ditemukan.
                      </TableCell>
                    </TableRow>
                  ) : (
                    pagedMedicines.map((med) => {
                      const stock = Number(med.stock);
                      const isLow = stock <= 10;
                      return (
                        <TableRow key={med.med_id} className="border-slate-200 hover:bg-slate-50/70">
                          <TableCell className="px-5 py-3.5 font-semibold text-slate-900">
                            {med.name}
                          </TableCell>
                          <TableCell className="px-5 py-3.5 text-xs text-slate-600">
                            {med.desc || '-'}
                          </TableCell>
                          <TableCell className="px-5 py-3.5">
                            <span
                              className={`rounded px-2 py-0.5 text-xs font-semibold capitalize ${
                                med.type === 'keras'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {med.type}
                            </span>
                          </TableCell>
                          <TableCell className="px-5 py-3.5">
                            <span
                              className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-bold ${
                                stock === 0
                                  ? 'bg-rose-600 text-white'
                                  : isLow
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-50 text-emerald-800'
                              }`}
                            >
                              {stock === 0 ? 'Habis (0)' : `${stock} unit`}
                            </span>
                          </TableCell>
                          <TableCell className="px-5 py-3.5 text-right">
                            <div className="inline-flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openEditMedicineModal(med)}
                                className="h-8 rounded-lg text-xs font-semibold hover:border-teal-600 hover:text-teal-700"
                              >
                                Edit / Restok
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                disabled={deletingMedId === med.med_id}
                                onClick={() => setDeleteMedTarget(med)}
                                className="h-8 rounded-lg bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                              >
                                Hapus
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
              <DataPagination
                page={medCurrentPage}
                totalPages={medTotalPages}
                onPageChange={setMedPage}
                totalItems={visibleMedicines.length}
                pageSize={PAGE_SIZE}
              />
            </div>
          </div>
        )}

        {/* TAB 3: VERIFIKASI & MONITORING JANJI TEMU */}
        {activeTab === 'appointments' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Verifikasi &amp; Monitoring Janji Temu
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Admin dapat memantau seluruh jadwal lintas poliklinik sekaligus
                menyetujui atau menolak pengajuan berstatus Pending.
              </p>
            </div>

            {aptFeedback.message && (
              <Alert
                variant={aptFeedback.type === 'error' ? 'destructive' : 'default'}
                className={
                  aptFeedback.type === 'error'
                    ? 'border-rose-200 bg-rose-50 text-rose-800'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                }
              >
                <AlertDescription
                  className={
                    aptFeedback.type === 'error'
                      ? 'text-rose-800'
                      : 'text-emerald-800'
                  }
                >
                  {aptFeedback.message}
                </AlertDescription>
              </Alert>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'all', label: `Semua (${appointments.length})` },
                {
                  id: 'pending',
                  label: `Menunggu Konfirmasi (${pendingAptCount})`,
                },
                { id: 'approved', label: 'Disetujui / Terjadwal' },
                { id: 'done', label: 'Selesai Diperiksa' },
                { id: 'closed', label: 'Ditolak / Dibatalkan' },
              ].map((pill) => (
                <Button
                  key={pill.id}
                  type="button"
                  variant={aptFilter === pill.id ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setAptFilter(pill.id)}
                  className={`h-8 rounded-full px-3.5 text-xs font-semibold ${
                    aptFilter === pill.id
                      ? ''
                      : 'border-slate-300 text-slate-600 hover:border-slate-400 hover:text-slate-900'
                  }`}
                >
                  {pill.label}
                </Button>
              ))}
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow className="border-slate-200 hover:bg-transparent">
                    <TableHead className="px-5 py-3.5 text-xs font-semibold uppercase text-slate-600">ID</TableHead>
                    <TableHead className="px-5 py-3.5 text-xs font-semibold uppercase text-slate-600">Pasien</TableHead>
                    <TableHead className="px-5 py-3.5 text-xs font-semibold uppercase text-slate-600">Dokter &amp; Poli</TableHead>
                    <TableHead className="px-5 py-3.5 text-xs font-semibold uppercase text-slate-600">Jadwal</TableHead>
                    <TableHead className="px-5 py-3.5 text-xs font-semibold uppercase text-slate-600">Status</TableHead>
                    <TableHead className="px-5 py-3.5 text-right text-xs font-semibold uppercase text-slate-600">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleAppointments.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="px-5 py-10 text-center text-sm text-slate-500"
                      >
                        Tidak ada janji temu pada kategori ini.
                      </TableCell>
                    </TableRow>
                  ) : (
                    pagedAppointments.map((apt) => (
                      <TableRow key={apt.apt_id} className="border-slate-200 hover:bg-slate-50/70">
                        <TableCell className="px-5 py-3.5 font-bold text-slate-700">
                          #{apt.apt_id}
                        </TableCell>
                        <TableCell className="px-5 py-3.5">
                          <div className="font-semibold text-slate-900">
                            {apt.patient_name}
                          </div>
                          <div className="max-w-xs truncate text-xs text-slate-500">
                            {apt.complaint}
                          </div>
                        </TableCell>
                        <TableCell className="px-5 py-3.5">
                          <div className="font-semibold text-slate-900">
                            {apt.doctor_name}
                          </div>
                          <div className="text-xs text-teal-700">
                            {apt.poli_name}
                          </div>
                        </TableCell>
                        <TableCell className="px-5 py-3.5 text-xs text-slate-700">
                          <div className="font-medium">
                            {formatDateID(apt.booking_date || apt.apt_date)}
                          </div>
                          <div className="text-slate-500">
                            Pukul {String(apt.start_time).slice(0, 5)} WITA
                          </div>
                        </TableCell>
                        <TableCell className="px-5 py-3.5">
                          <StatusBadge status={apt.status} />
                        </TableCell>
                        <TableCell className="px-5 py-3.5 text-right">
                          {apt.status === 'pending' ? (
                            <div className="inline-flex items-center gap-2">
                              <Button
                                size="sm"
                                disabled={processingAptId === apt.apt_id}
                                onClick={() =>
                                  handleApproveAppointment(apt.apt_id)
                                }
                                className="h-8 rounded-lg px-3 text-xs font-semibold"
                              >
                                Setujui
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                disabled={processingAptId === apt.apt_id}
                                onClick={() => {
                                  setRejectTarget(apt);
                                  setRejectReason('');
                                  setRejectError('');
                                }}
                                className="h-8 rounded-lg bg-rose-50 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                              >
                                Tolak
                              </Button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">-</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
              <DataPagination
                page={aptCurrentPage}
                totalPages={aptTotalPages}
                onPageChange={setAptPage}
                totalItems={visibleAppointments.length}
                pageSize={PAGE_SIZE}
              />
            </div>
          </div>
        )}

        {/* TAB 4: MANAJEMEN PENGGUNA */}
        {activeTab === 'users' && (
          <UserManagementTab
            users={users}
            polis={polis}
            currentUserId={user?.user_id}
            onRefresh={refreshData}
          />
        )}

        {/* TAB 5: MANAJEMEN POLIKLINIK */}
        {activeTab === 'polis' && (
          <PoliManagementTab polis={polis} onRefresh={refreshData} />
        )}
        {activeTab === 'analytics' && (
          <AnalyticsReportTab
            appointments={appointments}
            prescriptions={prescriptions}
            medicines={medicines}
            polis={polis}
            users={users}/>
        )}
          </div>
        </div>
      </SidebarInset>

      {/* MODAL TAMBAH / EDIT OBAT */}
      <Dialog open={medModalOpen} onOpenChange={setMedModalOpen}>
        <DialogContent className="max-w-md sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingMed ? `Edit / Restok: ${editingMed.name}` : 'Tambah Obat Baru'}
            </DialogTitle>
            <DialogDescription>
              Lengkapi data obat, kategori, dan jumlah stok farmasi.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveMedicine} className="space-y-4">
            {medError && (
              <Alert
                variant="destructive"
                className="border-rose-200 bg-rose-50 text-rose-800"
              >
                <AlertDescription className="text-rose-800">
                  {medError}
                </AlertDescription>
              </Alert>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="med-name" className="text-sm font-medium text-slate-700">
                Nama Obat <span className="text-rose-600">*</span>
              </Label>
              <Input
                id="med-name"
                type="text"
                required
                value={medName}
                onChange={(e) => setMedName(e.target.value)}
                placeholder="Contoh: Paracetamol 500mg"
                className="h-10 rounded-xl px-3.5 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="med-desc" className="text-sm font-medium text-slate-700">
                Deskripsi / Indikasi (Opsional)
              </Label>
              <Textarea
                id="med-desc"
                rows={2}
                value={medDesc}
                onChange={(e) => setMedDesc(e.target.value)}
                placeholder="Contoh: Analgesik dan penurun demam"
                className="min-h-20 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="med-type" className="text-sm font-medium text-slate-700">
                  Kategori <span className="text-rose-600">*</span>
                </Label>
                <Select value={medType} onValueChange={setMedType}>
                  <SelectTrigger id="med-type" className="h-10 w-full rounded-xl px-3.5 text-sm">
                    <SelectValue placeholder="Pilih kategori" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="biasa">Biasa</SelectItem>
                    <SelectItem value="keras">Keras</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="med-stock" className="text-sm font-medium text-slate-700">
                  Jumlah Stok <span className="text-rose-600">*</span>
                </Label>
                <Input
                  id="med-stock"
                  type="number"
                  min={0}
                  required
                  value={medStock}
                  onChange={(e) => setMedStock(e.target.value)}
                  className="h-10 rounded-xl px-3.5 text-sm"
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={savingMed}
                onClick={() => setMedModalOpen(false)}
                className="h-9 rounded-xl text-xs font-semibold"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={savingMed}
                className="h-9 rounded-xl px-5 text-xs font-semibold"
              >
                {savingMed ? 'Menyimpan...' : 'Simpan Data Obat'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL TOLAK JANJI TEMU OLEH ADMIN */}
      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => {
          if (!open && !rejecting) setRejectTarget(null);
        }}
      >
        <DialogContent className="max-w-md sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Tolak Janji Temu #{rejectTarget?.apt_id}
            </DialogTitle>
            <DialogDescription>
              Pasien:{' '}
              <strong className="text-slate-800">{rejectTarget?.patient_name}</strong>{' '}
              • Dokter: {rejectTarget?.doctor_name}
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
              <Label htmlFor="reject-reason" className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                Alasan Penolakan <span className="text-rose-600">*</span>
              </Label>
              <Textarea
                id="reject-reason"
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Contoh: Dokter berhalangan hadir, silakan pilih jadwal lain..."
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

      {/* MODAL KONFIRMASI HAPUS OBAT */}
      <ConfirmModal
        open={Boolean(deleteMedTarget)}
        title="Hapus Data Obat?"
        message={
          deleteMedTarget
            ? `Apakah Anda yakin ingin menghapus "${deleteMedTarget.name}" dari katalog farmasi? Obat yang sudah pernah masuk resep pasien tidak dapat dihapus.`
            : ''
        }
        loading={Boolean(deletingMedId)}
        onCancel={() => setDeleteMedTarget(null)}
        onConfirm={handleConfirmDeleteMedicine}
      />
    </SidebarProvider>
  );
}

'use client';

import { useState } from 'react';
import { CalendarClock, Pencil, Plus, Trash2 } from 'lucide-react';
import ConfirmModal from '@/components/ConfirmModal';
import { PRACTICE_DAYS } from '@/lib/constants';
import { formatEndTime } from '@/lib/format';
import {
  createScheduleAction,
  deleteScheduleAction,
  updateScheduleAction,
} from '@/app/actions/schedules';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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

export default function ScheduleManagementTab({ schedules, onRefresh }) {
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Modal Tambah / Edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSch, setEditingSch] = useState(null);
  const [day, setDay] = useState('Senin');
  const [startTime, setStartTime] = useState('09:00');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Modal Konfirmasi Hapus
  const [deletingId, setDeletingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  function openCreateModal() {
    setEditingSch(null);
    setDay('Senin');
    setStartTime('09:00');
    setFormError('');
    setModalOpen(true);
  }

  function openEditModal(sch) {
    setEditingSch(sch);
    setDay(sch.day || 'Senin');
    setStartTime(String(sch.start_time || '09:00').slice(0, 5));
    setFormError('');
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');

    if (!day || !startTime) {
      setFormError('Hari dan jam mulai wajib diisi.');
      return;
    }

    setSaving(true);
    try {
      const payload = { day, start_time: startTime };
      const result = editingSch
        ? await updateScheduleAction(editingSch.sch_id, payload)
        : await createScheduleAction(payload);

      if (!result.ok) {
        setFormError(result.error || 'Gagal menyimpan jadwal praktik.');
        return;
      }

      setModalOpen(false);
      setFeedback({
        type: 'success',
        message: result.message || 'Jadwal praktik berhasil disimpan.',
      });
      await onRefresh();
    } catch {
      setFormError('Terjadi kesalahan.');
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;

    setDeletingId(deleteTarget.sch_id);
    setFeedback({ type: '', message: '' });
    try {
      const result = await deleteScheduleAction(deleteTarget.sch_id);
      if (!result.ok) {
        setFeedback({
          type: 'error',
          message: result.error || 'Gagal menghapus jadwal.',
        });
        return;
      }

      setFeedback({
        type: 'success',
        message: result.message || 'Jadwal berhasil dihapus.',
      });
      await onRefresh();
    } catch {
      setFeedback({ type: 'error', message: 'Terjadi kesalahan.' });
    } finally {
      setDeletingId(null);
      setDeleteTarget(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Pengaturan Jadwal Praktik Saya
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Kelola slot ketersediaan konsultasi Anda. Setiap slot berdurasi tetap{' '}
            <strong>30 menit</strong> dan tidak boleh tumpang tindih.
          </p>
        </div>
        <Button onClick={openCreateModal} className="h-9 rounded-xl px-4 text-xs font-semibold">
          <Plus className="size-4" />
          Tambah Slot Jadwal
        </Button>
      </div>

      {feedback.message && (
        <Alert
          variant={feedback.type === 'error' ? 'destructive' : 'default'}
          className={
            feedback.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }
        >
          <AlertDescription
            className={
              feedback.type === 'error' ? 'text-rose-800' : 'text-emerald-800'
            }
          >
            {feedback.message}
          </AlertDescription>
        </Alert>
      )}

      {schedules.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center text-sm text-slate-500">
          Anda belum memiliki jadwal praktik. Klik &ldquo;+ Tambah Slot Jadwal&rdquo;
          untuk mulai mengatur ketersediaan konsultasi.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {schedules.map((sch) => {
            const start = String(sch.start_time).slice(0, 5);
            const end = formatEndTime(start, sch.duration || 30);

            return (
              <Card key={sch.sch_id} className="rounded-2xl ring-slate-200">
                <CardContent className="flex h-full flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <Badge
                        variant="secondary"
                        className="rounded-md bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-700 hover:bg-teal-50"
                      >
                        {sch.day}
                      </Badge>
                      <span className="text-xs font-medium text-slate-400">
                        {sch.duration || 30} menit
                      </span>
                    </div>
                    <p className="mt-3 flex items-center gap-1.5 text-lg font-bold text-slate-900">
                      <CalendarClock className="size-4 text-teal-600" />
                      {start} – {end} WITA
                    </p>
                  </div>

                  <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditModal(sch)}
                      className="h-8 rounded-lg text-xs font-semibold hover:border-teal-600 hover:text-teal-700"
                    >
                      <Pencil className="size-3.5" />
                      Edit
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={deletingId === sch.sch_id}
                      onClick={() => setDeleteTarget(sch)}
                      className="h-8 rounded-lg bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="size-3.5" />
                      {deletingId === sch.sch_id ? '...' : 'Hapus'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal Tambah / Edit Jadwal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingSch ? 'Edit Jadwal Praktik' : 'Tambah Jadwal Praktik'}
            </DialogTitle>
            <DialogDescription>
              Pilih hari dan jam mulai slot konsultasi. Durasi setiap slot tetap 30 menit.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
              <Alert
                variant="destructive"
                className="border-rose-200 bg-rose-50 text-rose-800"
              >
                <AlertDescription className="text-rose-800">
                  {formError}
                </AlertDescription>
              </Alert>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="schedule-day" className="text-sm font-medium text-slate-700">
                Hari Praktik <span className="text-rose-600">*</span>
              </Label>
              <Select value={day} onValueChange={setDay}>
                <SelectTrigger id="schedule-day" className="h-10 w-full rounded-xl px-3.5 text-sm">
                  <SelectValue placeholder="Pilih hari" />
                </SelectTrigger>
                <SelectContent>
                  {PRACTICE_DAYS.map((d) => (
                    <SelectItem key={d} value={d}>
                      {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="schedule-start" className="text-sm font-medium text-slate-700">
                  Jam Mulai <span className="text-rose-600">*</span>
                </Label>
                <Input
                  id="schedule-start"
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="h-10 rounded-xl px-3.5 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="schedule-duration" className="text-sm font-medium text-slate-700">
                  Durasi Konsultasi
                </Label>
                <Input
                  id="schedule-duration"
                  type="text"
                  readOnly
                  value="30 Menit (Tetap)"
                  className="h-10 cursor-not-allowed rounded-xl bg-slate-100 px-3.5 text-sm text-slate-500"
                />
              </div>
            </div>

            {startTime && (
              <p className="text-xs text-slate-500">
                Slot konsultasi: <strong>{day}</strong>, pukul{' '}
                <strong>
                  {startTime} – {formatEndTime(startTime, 30)} WITA
                </strong>
                .
              </p>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                className="h-9 rounded-xl text-xs font-semibold"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="h-9 rounded-xl px-5 text-xs font-semibold"
              >
                {saving ? 'Menyimpan...' : 'Simpan Jadwal'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Konfirmasi Hapus Jadwal */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Jadwal Praktik?"
        message={
          deleteTarget
            ? `Apakah Anda yakin ingin menghapus jadwal hari ${deleteTarget.day} pukul ${String(deleteTarget.start_time).slice(0, 5)} WITA? Jadwal yang sudah memiliki riwayat janji temu tidak dapat dihapus.`
            : ''
        }
        loading={Boolean(deletingId)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

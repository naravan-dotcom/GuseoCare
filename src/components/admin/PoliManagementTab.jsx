'use client';

import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import ConfirmModal from '@/components/ConfirmModal';
import {
  createPoliAction,
  deletePoliAction,
  updatePoliAction,
} from '@/app/actions/polis';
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
import { Textarea } from '@/components/ui/textarea';

export default function PoliManagementTab({ polis, onRefresh }) {
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPoli, setEditingPoli] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Modal Konfirmasi Hapus
  const [deletingId, setDeletingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  function openCreateModal() {
    setEditingPoli(null);
    setName('');
    setDescription('');
    setFormError('');
    setModalOpen(true);
  }

  function openEditModal(poli) {
    setEditingPoli(poli);
    setName(poli.name || '');
    setDescription(poli.desc || '');
    setFormError('');
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');

    if (!name.trim()) {
      setFormError('Nama poliklinik wajib diisi.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
      };
      const result = editingPoli
        ? await updatePoliAction(editingPoli.poli_id, payload)
        : await createPoliAction(payload);

      if (!result.ok) {
        setFormError(result.error || 'Gagal menyimpan poliklinik.');
        return;
      }

      setModalOpen(false);
      setFeedback({
        type: 'success',
        message: result.message || 'Poliklinik berhasil disimpan.',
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

    setDeletingId(deleteTarget.poli_id);
    setFeedback({ type: '', message: '' });
    try {
      const result = await deletePoliAction(deleteTarget.poli_id);
      if (!result.ok) {
        setFeedback({
          type: 'error',
          message: result.error || 'Gagal menghapus poliklinik.',
        });
        return;
      }

      setFeedback({
        type: 'success',
        message: result.message || 'Poliklinik berhasil dihapus.',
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
            Manajemen Unit Poliklinik
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Tambah, ubah, atau hapus unit layanan poliklinik RS Pendidikan
            Universitas Guseo.
          </p>
        </div>
        <Button onClick={openCreateModal} className="h-9 rounded-xl px-4 text-xs font-semibold">
          <Plus className="size-4" />
          Tambah Poliklinik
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

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {polis.length === 0 ? (
          <div className="col-span-full rounded-2xl border border-slate-200 bg-white py-14 text-center text-sm text-slate-500">
            Belum ada data poliklinik.
          </div>
        ) : (
          polis.map((poli) => (
            <Card key={poli.poli_id} className="rounded-2xl ring-slate-200">
              <CardContent className="flex h-full flex-col justify-between gap-4">
                <div>
                  <Badge
                    variant="secondary"
                    className="rounded-md bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-700 hover:bg-teal-50"
                  >
                    Poli #{poli.poli_id}
                  </Badge>
                  <h3 className="mt-2 text-base font-bold text-slate-900">
                    {poli.name}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {poli.desc || 'Belum ada deskripsi poliklinik.'}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEditModal(poli)}
                    className="h-8 rounded-lg text-xs font-semibold hover:border-teal-600 hover:text-teal-700"
                  >
                    <Pencil className="size-3.5" />
                    Edit
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={deletingId === poli.poli_id}
                    onClick={() => setDeleteTarget(poli)}
                    className="h-8 rounded-lg bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="size-3.5" />
                    {deletingId === poli.poli_id ? '...' : 'Hapus'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Modal Tambah / Edit Poliklinik */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingPoli ? 'Edit Poliklinik' : 'Tambah Poliklinik Baru'}
            </DialogTitle>
            <DialogDescription>
              Lengkapi informasi unit layanan poliklinik di bawah ini.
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
              <Label htmlFor="poli-name" className="text-sm font-medium text-slate-700">
                Nama Poliklinik <span className="text-rose-600">*</span>
              </Label>
              <Input
                id="poli-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Poli Gigi & Mulut"
                className="h-10 rounded-xl px-3.5 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="poli-desc" className="text-sm font-medium text-slate-700">
                Deskripsi Layanan
              </Label>
              <Textarea
                id="poli-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Jelaskan ruang lingkup layanan poliklinik ini..."
                className="min-h-24 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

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
                {saving ? 'Menyimpan...' : 'Simpan Poliklinik'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Konfirmasi Hapus Poliklinik */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Poliklinik?"
        message={
          deleteTarget
            ? `Apakah Anda yakin ingin menghapus "${deleteTarget.name}"? Poliklinik yang masih memiliki dokter terdaftar tidak dapat dihapus.`
            : ''
        }
        loading={Boolean(deletingId)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

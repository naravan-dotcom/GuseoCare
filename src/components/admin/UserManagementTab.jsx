'use client';

import { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import ConfirmModal from '@/components/ConfirmModal';
import DataPagination from '@/components/DataPagination';
import { formatDateShort, toDateInputValue } from '@/lib/format';
import {
  createUserAction,
  deleteUserAction,
  updateUserAction,
} from '@/app/actions/users';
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
import { cn } from '@/lib/utils';

const ROLE_BADGE_CLASSES = {
  admin: 'bg-slate-900 text-white hover:bg-slate-900',
  dokter: 'bg-teal-100 text-teal-800 hover:bg-teal-100',
  pasien: 'bg-sky-100 text-sky-800 hover:bg-sky-100',
};

const PAGE_SIZE = 10;

export default function UserManagementTab({
  users,
  polis,
  currentUserId,
  onRefresh,
}) {
  const [roleFilter, setRoleFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [sortOrder, setSortOrder] = useState('name-asc');
  const [page, setPage] = useState(1);

  // Modal Create / Edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('pasien');
  const [poliId, setPoliId] = useState('');
  const [bio, setBio] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Modal Konfirmasi Hapus
  const [deletingId, setDeletingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const roleCounts = useMemo(() => {
    return {
      all: users.length,
      admin: users.filter((u) => u.role === 'admin').length,
      dokter: users.filter((u) => u.role === 'dokter').length,
      pasien: users.filter((u) => u.role === 'pasien').length,
    };
  }, [users]);

  const visibleUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (dateFilter && toDateInputValue(u.created_at) !== dateFilter) return false;
      if (q) {
        const match =
          String(u.name || '').toLowerCase().includes(q) ||
          String(u.email || '').toLowerCase().includes(q) ||
          String(u.poli_name || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortOrder === 'name-asc') {
        return String(a.name || '').localeCompare(String(b.name || ''), 'id');
      }
      if (sortOrder === 'name-desc') {
        return String(b.name || '').localeCompare(String(a.name || ''), 'id');
      }
      return new Date(b.created_at || 0) - new Date(a.created_at || 0);
    });
  }, [users, roleFilter, dateFilter, search, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(visibleUsers.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedUsers = visibleUsers.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  useEffect(() => {
    setPage(1);
  }, [roleFilter, dateFilter, search, sortOrder]);

  function openCreateModal() {
    setEditingUser(null);
    setName('');
    setEmail('');
    setPassword('');
    setRole('pasien');
    setPoliId(polis[0]?.poli_id ? String(polis[0].poli_id) : '');
    setBio('');
    setFormError('');
    setModalOpen(true);
  }

  function openEditModal(u) {
    setEditingUser(u);
    setName(u.name || '');
    setEmail(u.email || '');
    setPassword('');
    setRole(u.role || 'pasien');
    setPoliId(
      u.poli_id
        ? String(u.poli_id)
        : polis[0]?.poli_id
        ? String(polis[0].poli_id)
        : ''
    );
    setBio(u.bio || '');
    setFormError('');
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');

    if (!name.trim() || !email.trim()) {
      setFormError('Nama lengkap dan email wajib diisi.');
      return;
    }
    if (!editingUser && !password.trim()) {
      setFormError('Password wajib diisi untuk pengguna baru.');
      return;
    }
    if (role === 'dokter' && !poliId) {
      setFormError('Poliklinik wajib dipilih untuk peran Dokter.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        email: email.trim(),
        password: password.trim() || undefined,
        role,
        poli_id: role === 'dokter' ? Number(poliId) : null,
        bio: role === 'dokter' ? bio.trim() : null,
      };
      const result = editingUser
        ? await updateUserAction(editingUser.user_id, payload)
        : await createUserAction(payload);

      if (!result.ok) {
        setFormError(result.error || 'Gagal menyimpan data pengguna.');
        return;
      }

      setModalOpen(false);
      setFeedback({
        type: 'success',
        message: result.message || 'Data pengguna berhasil disimpan.',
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

    setDeletingId(deleteTarget.user_id);
    setFeedback({ type: '', message: '' });
    try {
      const result = await deleteUserAction(deleteTarget.user_id);
      if (!result.ok) {
        setFeedback({
          type: 'error',
          message: result.error || 'Gagal menghapus pengguna.',
        });
        return;
      }

      setFeedback({
        type: 'success',
        message: result.message || 'Pengguna berhasil dihapus.',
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
            Manajemen Pengguna (Admin, Dokter &amp; Pasien)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Kelola akun seluruh pengguna sistem, tetapkan poliklinik dokter, dan
            filter berdasarkan peran atau tanggal registrasi.
          </p>
        </div>
        <Button onClick={openCreateModal} className="h-9 rounded-xl px-4 text-xs font-semibold">
          <Plus className="size-4" />
          Tambah Pengguna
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

      {/* Filter Peran, Tanggal Registrasi, dan Pencarian */}
      <div className="flex flex-col gap-4">
        {/* Baris 1: Filter Role */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
          {[
            { id: 'all', label: `Semua (${roleCounts.all})` },
            { id: 'admin', label: `Admin (${roleCounts.admin})` },
            { id: 'dokter', label: `Dokter (${roleCounts.dokter})` },
            { id: 'pasien', label: `Pasien (${roleCounts.pasien})` },
          ].map((pill) => (
            <Button
              key={pill.id}
              type="button"
              variant={roleFilter === pill.id ? 'default' : 'outline'}
              size="sm"
              onClick={() => setRoleFilter(pill.id)}
              className={cn(
                'h-8 rounded-full px-4 text-xs font-semibold',
                roleFilter === pill.id
                  ? ''
                  : 'border-slate-300 text-slate-600 hover:border-slate-400 hover:text-slate-900'
              )}
            >
              {pill.label}
            </Button>
          ))}
        </div>

        {/* Baris 2: Search di kiri, Filter Tanggal & Sort di kanan */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, email, atau poli..."
            className="h-9 w-full rounded-xl px-3.5 text-xs sm:w-72"
          />

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                title="Filter berdasarkan tanggal registrasi"
                className="h-9 w-auto rounded-xl px-3 text-xs"
              />
              {dateFilter && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setDateFilter('')}
                  className="h-8 px-2 text-xs font-semibold text-teal-700 hover:bg-teal-50 hover:text-teal-800"
                >
                  Reset
                </Button>
              )}
            </div>

            <Select value={sortOrder} onValueChange={setSortOrder}>
              <SelectTrigger className="h-9 w-48 rounded-xl px-3 text-xs font-medium">
                <SelectValue placeholder="Urutkan" />
              </SelectTrigger>
              <SelectContent align="end">
                <SelectItem value="name-asc">Urutkan: Nama A–Z</SelectItem>
                <SelectItem value="name-desc">Urutkan: Nama Z–A</SelectItem>
                <SelectItem value="newest">Urutkan: Registrasi Terbaru</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Tabel Pengguna */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <Table>
          <TableHeader className="bg-slate-50">
            <TableRow className="border-slate-200 hover:bg-transparent">
              <TableHead className="px-5 py-3.5 text-xs font-semibold uppercase text-slate-600">
                Nama &amp; Email
              </TableHead>
              <TableHead className="px-5 py-3.5 text-xs font-semibold uppercase text-slate-600">
                Peran
              </TableHead>
              <TableHead className="px-5 py-3.5 text-xs font-semibold uppercase text-slate-600">
                Poliklinik (Dokter)
              </TableHead>
              <TableHead className="px-5 py-3.5 text-xs font-semibold uppercase text-slate-600">
                Tgl Registrasi
              </TableHead>
              <TableHead className="px-5 py-3.5 text-right text-xs font-semibold uppercase text-slate-600">
                Aksi
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleUsers.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="px-5 py-10 text-center text-sm text-slate-500"
                >
                  Tidak ada pengguna yang sesuai dengan filter.
                </TableCell>
              </TableRow>
            ) : (
              pagedUsers.map((u) => (
                <TableRow key={u.user_id} className="border-slate-200 hover:bg-slate-50/70">
                  <TableCell className="px-5 py-3.5">
                    <div className="font-semibold text-slate-900">{u.name}</div>
                    <div className="text-xs text-slate-500">{u.email}</div>
                  </TableCell>
                  <TableCell className="px-5 py-3.5">
                    <Badge
                      className={cn(
                        'rounded-md px-2.5 py-0.5 text-xs font-semibold capitalize',
                        ROLE_BADGE_CLASSES[u.role] ||
                          'bg-slate-100 text-slate-700 hover:bg-slate-100'
                      )}
                    >
                      {u.role}
                    </Badge>
                  </TableCell>
                  <TableCell className="px-5 py-3.5 text-xs text-slate-700">
                    {u.role === 'dokter' ? u.poli_name || '-' : '-'}
                  </TableCell>
                  <TableCell className="px-5 py-3.5 text-xs text-slate-600">
                    {formatDateShort(u.created_at)}
                  </TableCell>
                  <TableCell className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditModal(u)}
                        className="h-8 rounded-lg text-xs font-semibold hover:border-teal-600 hover:text-teal-700"
                      >
                        <Pencil className="size-3.5" />
                        Edit
                      </Button>
                      {Number(u.user_id) !== Number(currentUserId) && (
                        <Button
                          variant="destructive"
                          size="sm"
                          disabled={deletingId === u.user_id}
                          onClick={() => setDeleteTarget(u)}
                          className="h-8 rounded-lg bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="size-3.5" />
                          {deletingId === u.user_id ? '...' : 'Hapus'}
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <DataPagination
          page={currentPage}
          totalPages={totalPages}
          onPageChange={setPage}
          totalItems={visibleUsers.length}
          pageSize={PAGE_SIZE}
        />
      </div>

      {/* Modal Tambah / Edit Pengguna */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingUser ? 'Edit Pengguna' : 'Tambah Pengguna Baru'}
            </DialogTitle>
            <DialogDescription>
              Isi data akun, tentukan peran, dan lengkapi data dokter bila diperlukan.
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
              <Label htmlFor="user-name" className="text-sm font-medium text-slate-700">
                Nama Lengkap <span className="text-rose-600">*</span>
              </Label>
              <Input
                id="user-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 rounded-xl px-3.5 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="user-email" className="text-sm font-medium text-slate-700">
                Email <span className="text-rose-600">*</span>
              </Label>
              <Input
                id="user-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-10 rounded-xl px-3.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="user-role" className="text-sm font-medium text-slate-700">
                  Peran <span className="text-rose-600">*</span>
                </Label>
                <Select value={role} onValueChange={setRole}>
                  <SelectTrigger id="user-role" className="h-10 w-full rounded-xl px-3.5 text-sm">
                    <SelectValue placeholder="Pilih peran" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pasien">Pasien</SelectItem>
                    <SelectItem value="dokter">Dokter</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="user-password" className="text-sm font-medium text-slate-700">
                  Password {editingUser ? '(Opsional)' : '*'}
                </Label>
                <Input
                  id="user-password"
                  type="password"
                  required={!editingUser}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    editingUser ? 'Kosongkan jika tetap' : 'Min. 6 karakter'
                  }
                  className="h-10 rounded-xl px-3.5 text-sm"
                />
              </div>
            </div>

            {role === 'dokter' && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="user-poli" className="text-sm font-medium text-slate-700">
                    Poliklinik <span className="text-rose-600">*</span>
                  </Label>
                  <Select value={poliId} onValueChange={setPoliId}>
                    <SelectTrigger id="user-poli" className="h-10 w-full rounded-xl px-3.5 text-sm">
                      <SelectValue placeholder="Pilih poliklinik" />
                    </SelectTrigger>
                    <SelectContent>
                      {polis.map((p) => (
                        <SelectItem key={p.poli_id} value={String(p.poli_id)}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="user-bio" className="text-sm font-medium text-slate-700">
                    Bio / Spesialisasi Dokter
                  </Label>
                  <Textarea
                    id="user-bio"
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Contoh: Spesialis Penyakit Dalam Konsultan"
                    className="min-h-20 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
              </>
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
                {saving ? 'Menyimpan...' : 'Simpan Pengguna'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Konfirmasi Hapus Pengguna */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Pengguna?"
        message={
          deleteTarget
            ? `Apakah Anda yakin ingin menghapus "${deleteTarget.name}" (${deleteTarget.role})? Tindakan ini bersifat permanen dan tidak dapat dibatalkan.`
            : ''
        }
        loading={Boolean(deletingId)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

'use client';

import FormError from '@/components/shared/FormError';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export default function RejectAppointmentModal({
  open,
  title,
  description,
  reason,
  error,
  submitting,
  onReasonChange,
  onCancel,
  onSubmit,
  textareaId,
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !submitting) onCancel();
      }}
    >
      <DialogContent className="max-w-md sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4">
          <FormError message={error} />

          <div className="space-y-1.5">
            <Label
              htmlFor={textareaId}
              className="text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Alasan Penolakan <span className="text-rose-600">*</span>
            </Label>
            <Textarea
              id={textareaId}
              rows={3}
              required
              value={reason}
              onChange={(event) => onReasonChange(event.target.value)}
              placeholder="Contoh: Dokter berhalangan hadir, silakan pilih jadwal lain..."
              className="min-h-24 rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={onCancel}
              className="h-9 rounded-xl text-xs font-semibold"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="h-9 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700"
            >
              {submitting ? 'Mengirim...' : 'Konfirmasi Penolakan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

import MedicineTypeBadge from '@/components/shared/MedicineTypeBadge';
import StatusBadge from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

const INFO_SECTIONS = [
  { key: 'diagnosis', label: 'Diagnosis Medis', className: 'font-bold text-slate-900' },
  { key: 'action', label: 'Tindakan Klinis', className: 'font-medium text-slate-800' },
  { key: 'notes', label: 'Catatan & Anjuran', className: 'text-slate-700' },
];

export default function MedicalRecordCard({
  record,
  eyebrow,
  title,
  onPrint,
}) {
  const items = Array.isArray(record.prescription_items)
    ? record.prescription_items
    : [];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            {eyebrow}
          </span>
          <h3 className="mt-1 text-lg font-bold text-slate-900">{title}</h3>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {record.prs_id && record.prescription_status && (
            <StatusBadge status={record.prescription_status} />
          )}
          {onPrint && (
            <Button
              variant="outline"
              size="sm"
              onClick={onPrint}
              className="h-8 rounded-xl text-xs font-semibold hover:border-teal-600 hover:bg-teal-50 hover:text-teal-700"
            >
              Cetak / Unduh PDF
            </Button>
          )}
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {INFO_SECTIONS.map((section) => (
          <div key={section.key} className="rounded-xl bg-slate-50 p-4">
            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              {section.label}
            </span>
            <p className={`mt-1 text-sm ${section.className}`}>
              {record[section.key] || '-'}
            </p>
          </div>
        ))}
      </div>

      {record.prs_id && items.length > 0 && (
        <div className="mt-5 border-t border-slate-200 pt-4">
          <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-700">
            Rincian Resep Obat (No. Resep #{record.prs_id})
          </h4>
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
                {items.map((item, index) => (
                  <TableRow
                    key={item.prsi_id || index}
                    className="border-slate-200 hover:bg-slate-50/70"
                  >
                    <TableCell className="px-4 py-3 font-semibold text-slate-900">
                      {item.medicine_name}
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <MedicineTypeBadge type={item.medicine_type} />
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
  );
}

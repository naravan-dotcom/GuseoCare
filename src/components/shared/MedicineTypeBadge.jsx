import { Badge } from '@/components/ui/badge';

export default function MedicineTypeBadge({ type }) {
  const isHard = type === 'keras';

  return (
    <Badge
      className={`rounded px-2 py-0.5 text-xs font-semibold capitalize ${
        isHard
          ? 'bg-rose-100 text-rose-800 hover:bg-rose-100'
          : 'bg-slate-100 text-slate-700 hover:bg-slate-100'
      }`}
    >
      {type}
    </Badge>
  );
}

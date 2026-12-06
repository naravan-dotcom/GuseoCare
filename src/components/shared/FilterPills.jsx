import { Button } from '@/components/ui/button';

export default function FilterPills({
  items,
  value,
  onChange,
  className = '',
}) {
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {items.map((pill) => {
        const isActive = value === pill.id;

        return (
          <Button
            key={pill.id}
            type="button"
            variant={isActive ? 'default' : 'outline'}
            size="sm"
            onClick={() => onChange(pill.id)}
            className={`h-8 rounded-full px-3.5 text-xs font-semibold ${
              isActive
                ? ''
                : 'border-slate-300 text-slate-600 hover:border-slate-400 hover:text-slate-900'
            }`}
          >
            {pill.label}
          </Button>
        );
      })}
    </div>
  );
}

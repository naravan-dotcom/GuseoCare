export default function EmptyState({ children, className = '' }) {
  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white py-14 text-center text-sm text-slate-500 ${className}`}
    >
      {children}
    </div>
  );
}

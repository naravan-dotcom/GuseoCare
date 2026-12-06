export default function PortalHeader({
  eyebrow,
  title,
  description,
  stats = [],
}) {
  return (
    <section className="border-b border-slate-800 bg-slate-900 py-10 text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-teal-400">
              {eyebrow}
            </p>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {title}
            </h1>
            <p className="mt-1 text-sm text-slate-300">{description}</p>
          </div>

          {stats.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:flex">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-slate-700 bg-slate-800 px-5 py-3"
                >
                  <span className="block text-xs font-medium text-slate-400">
                    {stat.label}
                  </span>
                  <span
                    className={`mt-0.5 block text-2xl font-bold ${
                      stat.valueClassName || 'text-white'
                    }`}
                  >
                    {stat.value}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

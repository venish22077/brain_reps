export default function DashboardLoading() {
  return (
    <div
      className="mx-auto max-w-7xl animate-pulse space-y-6 px-4 py-5 sm:px-6 lg:px-8 lg:py-6"
      aria-busy="true"
      aria-label="Loading dashboard"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="h-8 w-52 rounded-lg bg-stone-200/80" />
          <div className="h-4 w-80 max-w-full rounded bg-stone-200/60" />
        </div>
        <div className="h-10 w-36 rounded-xl bg-orange-200/70" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-28 rounded-2xl border border-stone-200/80 bg-white p-5 shadow-xs"
          >
            <div className="h-3.5 w-24 rounded bg-stone-200/70" />
            <div className="mt-3 h-7 w-16 rounded bg-stone-200/80" />
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="h-72 rounded-2xl border border-stone-200/80 bg-white lg:col-span-8" />
        <div className="h-72 rounded-2xl border border-stone-200/80 bg-white lg:col-span-4" />
      </div>
    </div>
  );
}

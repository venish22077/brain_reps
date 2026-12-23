export default function RootLoading() {
  return (
    <div
      className="mx-auto max-w-7xl animate-pulse space-y-6 px-4 py-6 sm:px-6 lg:px-8"
      aria-busy="true"
      aria-label="Loading BrainReps workspace"
    >
      <div className="h-9 w-56 rounded-xl bg-stone-200/75" />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-56 rounded-2xl border border-stone-200/80 bg-white p-4 shadow-xs"
          >
            <div className="h-28 rounded-xl bg-stone-200/65" />
            <div className="mt-4 h-4 w-3/4 rounded bg-stone-200/70" />
            <div className="mt-2 h-3 w-1/2 rounded bg-stone-100" />
          </div>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="h-20 rounded-xl border border-stone-200/80 bg-white/90"
          />
        ))}
      </div>
    </div>
  );
}

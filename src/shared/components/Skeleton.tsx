export function SkeletonRows({ rows = 10 }: { rows?: number }) {
  return (
    <div
      aria-hidden="true"
      className="animate-pulse divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white"
    >
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-3.5">
          <div className="h-3 w-16 rounded bg-slate-200" />
          <div className="h-3 flex-1 rounded bg-slate-200" />
          <div className="hidden h-3 w-20 rounded bg-slate-200 sm:block" />
          <div className="h-5 w-16 rounded-md bg-slate-200" />
          <div className="hidden h-3 w-28 rounded bg-slate-200 md:block" />
        </div>
      ))}
    </div>
  );
}

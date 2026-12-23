export default function DashboardLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading dashboard">
      <div className="h-44 animate-pulse rounded-[1.6rem] bg-muted/70" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-[8.25rem] animate-pulse rounded-[1.4rem] bg-muted/70" />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="h-80 animate-pulse rounded-[1.5rem] bg-muted/70" />
        <div className="h-80 animate-pulse rounded-[1.5rem] bg-muted/70" />
      </div>
      <span className="sr-only">Loading your dashboard…</span>
    </div>
  );
}

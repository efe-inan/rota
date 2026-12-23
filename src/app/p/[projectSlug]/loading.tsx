export default function PortalLoading() {
  return (
    <div className="min-h-screen bg-[var(--bg)] p-6" role="status" aria-label="Loading portal">
      <div className="mx-auto max-w-5xl space-y-4 animate-pulse">
        <div className="h-12 w-full rounded-xl bg-[var(--surface-muted)]" />
        <div className="h-24 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)]" />
        <div className="h-24 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)]" />
      </div>
    </div>
  );
}

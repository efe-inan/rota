export default function WorkspaceLoading() {
  return (
    <div className="space-y-4 animate-pulse" role="status" aria-label="Loading">
      <div className="h-7 w-48 rounded-lg bg-[var(--surface-muted)]" />
      <div className="h-4 w-72 rounded bg-[var(--surface-muted)]" />
      <div className="mt-6 space-y-3">
        <div className="h-16 rounded-xl border border-[var(--border)] bg-[var(--surface)]" />
        <div className="h-16 rounded-xl border border-[var(--border)] bg-[var(--surface)]" />
        <div className="h-16 rounded-xl border border-[var(--border)] bg-[var(--surface)]" />
      </div>
    </div>
  );
}

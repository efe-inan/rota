'use client';

export default function WorkspaceError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-soft)] p-6 space-y-3" role="alert">
      <h2 className="text-base font-semibold text-[var(--danger-ink)]">
        Something went wrong loading this view
      </h2>
      <p className="text-xs text-[var(--danger)]">
        Please try again. If the problem persists, refresh the page.
      </p>
      <button
        type="button"
        onClick={reset}
        className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer"
      >
        Try again
      </button>
    </div>
  );
}

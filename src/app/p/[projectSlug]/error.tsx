'use client';

export default function PortalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg)] p-6">
      <div className="max-w-md rounded-xl border border-[var(--danger-border)] bg-[var(--danger-soft)] p-6 text-center space-y-3" role="alert">
        <h1 className="text-base font-semibold text-[var(--danger-ink)]">
          Could not load this portal
        </h1>
        <button
          type="button"
          onClick={reset}
          className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--ink)] cursor-pointer"
        >
          Retry
        </button>
      </div>
    </div>
  );
}

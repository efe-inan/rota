export function LogoMark({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Left vertical stem (main rail) */}
      <rect
        x="3.5"
        y="3"
        width="3.8"
        height="18"
        rx="0.7"
        className="fill-[var(--ink)]"
      />
      {/* Upper bowl loop */}
      <path
        d="M9.1 3H14.8C18.06 3 20.6 5.48 20.6 8.58C20.6 11.68 18.06 14.15 14.8 14.15H9.1V10.58H14.5C15.72 10.58 16.72 9.68 16.72 8.58C16.72 7.48 15.72 6.58 14.5 6.58H9.1V3Z"
        className="fill-[var(--ink)]"
      />
      {/* Forward-branching route leg */}
      <path
        d="M9.3 15.45H14.55L20.5 21H15.1L9.3 15.45Z"
        className="fill-[#2563eb] dark:fill-[#3b82f6]"
      />
    </svg>
  );
}

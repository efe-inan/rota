export function LogoMark({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        width="24"
        height="24"
        rx="6"
        className="fill-[#111113] dark:fill-[#1f1f24] stroke-transparent dark:stroke-[#3a3a42]"
        strokeWidth="1"
      />
      <path
        d="M6.5 16.5L10.5 12.5L13.5 14.5L17.5 8.5"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="17.5" cy="8.5" r="2" fill="#3b82f6" />
    </svg>
  );
}

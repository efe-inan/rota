import { ExternalLink } from 'lucide-react';

export const AUTHOR_PORTFOLIO_URL = 'https://efeinan.dev';
export const AUTHOR_GITHUB_URL = 'https://github.com/efe-inan';

function GitHubIcon({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.72.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.76 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.58.23 2.75.11 3.04.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.13v3.16c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

export function AuthorLinks({
  portfolioLabel = 'efeinan.dev',
  githubLabel = 'GitHub',
  className = '',
}: {
  portfolioLabel?: string;
  githubLabel?: string;
  className?: string;
}) {
  return (
    <div className={`inline-flex flex-wrap items-center gap-4 ${className}`}>
      <a
        href={AUTHOR_PORTFOLIO_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
      >
        <span>{portfolioLabel}</span>
        <ExternalLink className="h-3 w-3 opacity-70" />
      </a>
      <a
        href={AUTHOR_GITHUB_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
      >
        <GitHubIcon className="h-3.5 w-3.5" />
        <span>{githubLabel}</span>
      </a>
    </div>
  );
}
